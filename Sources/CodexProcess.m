#import <AppKit/AppKit.h>
#import <Security/Security.h>
#include <spawn.h>
#include <unistd.h>

// Exported by libSystem, but not a public SDK API. Fail closed if unavailable.
extern int responsibility_spawnattrs_setdisclaim(posix_spawnattr_t, int) __attribute__((weak_import));
extern char **environ;

static BOOL isOfficialClient(NSBundle *bundle, NSString *executable) {
    if (![bundle.executablePath isEqualToString:executable]) return NO;
    SecStaticCodeRef code = NULL;
    SecRequirementRef rule = NULL;
    CFStringRef requirement = CFSTR("anchor apple generic and certificate leaf[subject.OU] = \"2DC432GLL2\" and identifier \"com.openai.codex\"");
    BOOL valid = SecStaticCodeCreateWithPath((__bridge CFURLRef)bundle.bundleURL, kSecCSDefaultFlags, &code) == errSecSuccess &&
        SecRequirementCreateWithString(requirement, kSecCSDefaultFlags, &rule) == errSecSuccess &&
        SecStaticCodeCheckValidity(code, kSecCSStrictValidate, rule) == errSecSuccess;
    if (rule) CFRelease(rule);
    if (code) CFRelease(code);
    return valid;
}

static int requestQuit(NSString *executable) {
    for (NSRunningApplication *client in [NSRunningApplication runningApplicationsWithBundleIdentifier:@"com.openai.codex"]) {
        if (![client.executableURL.path isEqualToString:executable]) continue;
        if (!client.terminated && ![client terminate]) {
            fprintf(stderr, "请先正常退出 Codex，再应用主题\n");
            return 1;
        }
        return 0;
    }
    return 0;
}

static int launchClient(char *executable) {
    // Preserve the PID and inherited Chromium pipes (3/4). The official app
    // becomes responsible for its own privacy requests, as on a Finder launch.
    posix_spawnattr_t attributes;
    int error = posix_spawnattr_init(&attributes);
    if (!error) error = posix_spawnattr_setflags(&attributes, POSIX_SPAWN_SETEXEC);
    if (!error) error = responsibility_spawnattrs_setdisclaim(&attributes, 1);
    // Keep helper diagnostics, but keep client output out of the workshop log.
    posix_spawn_file_actions_t actions;
    if (!error) error = posix_spawn_file_actions_init(&actions);
    if (!error) error = posix_spawn_file_actions_adddup2(&actions, STDOUT_FILENO, STDERR_FILENO);
    char *args[] = {executable, "--remote-debugging-pipe", NULL};
    if (!error) error = posix_spawn(NULL, executable, &actions, &attributes, args, environ);
    fprintf(stderr, "无法独立启动官方客户端：%s\n", strerror(error));
    return 1;
}

int main(int argc, char **argv) {
    @autoreleasepool {
        if (argc != 3) return 2;
        if (!responsibility_spawnattrs_setdisclaim) {
            fprintf(stderr, "当前系统不支持独立权限启动，请直接打开官方客户端\n");
            return 1;
        }
        NSString *path = [NSString stringWithUTF8String:argv[2]];
        NSString *bundlePath = path.stringByDeletingLastPathComponent.stringByDeletingLastPathComponent.stringByDeletingLastPathComponent;
        if (!isOfficialClient([NSBundle bundleWithPath:bundlePath], path)) {
            fprintf(stderr, "官方客户端身份校验失败\n");
            return 1;
        }
        if (!strcmp(argv[1], "--check")) return 0;
        if (!strcmp(argv[1], "--launch")) return launchClient(argv[2]);
        if (!strcmp(argv[1], "--restart-existing")) return requestQuit(path);
        return 2;
    }
}
