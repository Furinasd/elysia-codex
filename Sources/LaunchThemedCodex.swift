import AppKit

@main
struct LaunchThemedCodex {
    static func main() {
        let app = NSApplication.shared
        app.finishLaunching()

        let studio = Bundle.main.bundleURL.deletingLastPathComponent()
            .appendingPathComponent("小小GPT美化工坊.app")
        let launch = NSWorkspace.OpenConfiguration()
        launch.activates = false
        let action = URL(string: "elysia-codex-studio://open-saved-theme")!
        NSWorkspace.shared.open([action], withApplicationAt: studio, configuration: launch) { _, error in
            DispatchQueue.main.async {
                if let error { showError("无法打开配套工坊：\(error.localizedDescription)") }
                NSApp.terminate(nil)
            }
        }
        app.run()
    }

    private static func showError(_ message: String) {
        NSApp.activate()
        let alert = NSAlert()
        alert.messageText = "美化版 Codex"
        alert.informativeText = message
        alert.addButton(withTitle: "好")
        alert.runModal()
    }
}
