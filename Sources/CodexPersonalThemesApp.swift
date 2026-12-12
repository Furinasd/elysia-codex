import SwiftUI
import AppKit
import AVFoundation

enum DeploymentMode: String, CaseIterable, Identifiable {
    case dynamic = "动态部署"
    case staticImage = "静态部署"
    var id: String { rawValue }
}

struct ThemePreset: Identifiable, Codable, Hashable {
    let id: String
    let name: String
    let subtitle: String
    let artwork: String?
    let video: String?
    let brandSubtitle: String?
    let tagline: String?
    let statusText: String?
    let quote: String?
    let ribbonText: String?
    let sidebarTitle: String?
    let sidebarSubtitle: String?
    let polaroidCaption: String?
    let chatHeading: String?
    let workHeading: String?
    let codexHeading: String?
    let background: String
    let panel: String
    let panelAlt: String
    let accent: String
    let accentAlt: String
    let secondary: String
    let highlight: String
    let text: String
    let muted: String
    let line: String
    let opacity: Double
    let brightness: Double
    let saturation: Double
}

/// Only explicit application writes these options. The client can also change
/// individual values while this window is in the background.
struct ElysiaOptions: Codable, Equatable {
    var day = "wine"
    var mode = "auto"
    var pic = "back"
    var motion = 1
    var voice = false
    var style = 0
    var effects = true
    var volume = 0.68
    var greet = true
    var finish = true
    var petals = true
    var reward = true
    var stamp = true

    static func read(from url: URL) throws -> Self {
        let value = try JSONDecoder().decode(Self.self, from: Data(contentsOf: url))
        guard ["wine", "blush"].contains(value.day),
              ["auto", "day", "night"].contains(value.mode),
              ["back", "letter"].contains(value.pic),
              (0...3).contains(value.motion), (0...1).contains(value.style),
              (0...1).contains(value.volume) else { throw CocoaError(.fileReadCorruptFile) }
        return value
    }

    /// Import only values changed by the client since the last read. This
    /// also resolves conflicting edits in favor of the latest external edit.
    mutating func mergeChanges(from fresh: Self, since old: Self) {
        func merge<T: Equatable>(_ key: WritableKeyPath<Self, T>, in draft: inout Self) {
            if fresh[keyPath: key] != old[keyPath: key] {
                draft[keyPath: key] = fresh[keyPath: key]
            }
        }
        merge(\.day, in: &self)
        merge(\.mode, in: &self)
        merge(\.pic, in: &self)
        merge(\.motion, in: &self)
        merge(\.voice, in: &self)
        merge(\.style, in: &self)
        merge(\.effects, in: &self)
        merge(\.volume, in: &self)
        merge(\.greet, in: &self)
        merge(\.finish, in: &self)
        merge(\.petals, in: &self)
        merge(\.reward, in: &self)
        merge(\.stamp, in: &self)
    }
}

@main
enum StudioEntry {
    @MainActor static func main() {
        guard CommandLine.arguments.contains("--prepare-elysia-v5") else {
            QingyuThemeStudioApp.main()
            return
        }
        do {
            try ThemeModel().prepareElysiaV5()
            print("已准备始源花海 5.0 的本地配置与素材。")
        } catch {
            FileHandle.standardError.write(Data("无法准备主题：\(error.localizedDescription)\n".utf8))
            exit(EXIT_FAILURE)
        }
    }
}

struct QingyuThemeStudioApp: App {
    @StateObject private var model = ThemeModel()

    var body: some Scene {
        WindowGroup("小小GPT美化工坊") {
            ContentView()
                .environmentObject(model)
                .onOpenURL { url in
                    if url.absoluteString == "elysia-codex-studio://open-saved-theme" {
                        model.launchSavedTheme()
                    }
                }
                .frame(minWidth: 820, minHeight: 620)
        }
        .defaultSize(width: 964, height: 704)
        .windowStyle(.hiddenTitleBar)
        .commands {
            CommandGroup(replacing: .appInfo) {
                Button("关于 小小GPT美化工坊") { model.showAbout() }
            }
        }
    }
}

@MainActor
final class ThemeModel: ObservableObject {
    @Published var options = ElysiaOptions()
    private var lastOptions = ElysiaOptions()
    private var optionsURL: URL { supportURL.appendingPathComponent("elysia5.json") }
    private var sample: AVAudioPlayer?
    var isElysia: Bool { selectedPresetID == "elysia-origin" }
    @Published var opacity = 0.88
    @Published var brightness = 0.98
    @Published var blur = 0.0
    @Published var saturation = 0.94
    @Published private(set) var taskPortraitPan = 50.0
    @Published var readingPaper = 0.5
    @Published var reduceTransparency = false
    @Published var reduceMotion = false
    @Published var easterEggs = true
    @Published private(set) var savedComposition: UUID?
    @Published private(set) var starImprints: Set<Int> = []
    @Published var taskBackground = true
    @Published var particles = false
    @Published var deploymentMode: DeploymentMode = .dynamic
    @Published var selectedPresetID = "elysia-origin"
    @Published var videoURL: URL?
    @Published var imageURL: URL?
    @Published var posterURL: URL?
    @Published var presets: [ThemePreset] = ThemeModel.builtInPresets
    @Published var status = "当前为预览，应用后保存设置。"
    @Published var isBusy = false
    private let fm = FileManager.default
    @Published private(set) var hasVoicePack = false
    private var voiceURL: URL { supportURL.appendingPathComponent(VoicePack.folder) }
    private let supportURL: URL
    private var themeURL: URL { supportURL.appendingPathComponent("theme", isDirectory: true) }
    private var presetURL: URL { supportURL.appendingPathComponent("presets", isDirectory: true) }
    private var engineURL: URL {
        Bundle.main.resourceURL!.appendingPathComponent("Engine", isDirectory: true)
    }
    private static let curatedStarterArtwork = "elysia-v5-back.png"
    init(supportURL: URL = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/QingyuThemeStudio", isDirectory: true)) {
        self.supportURL = supportURL
        hasVoicePack = VoicePack.files.allSatisfy { fm.fileExists(atPath: voiceURL.appendingPathComponent($0).path) }
        let positionFile = themeURL.appendingPathComponent("task-portrait.json")
        if let data = try? Data(contentsOf: positionFile),
           let position = try? JSONDecoder().decode(Int.self, from: data),
           (0...100).contains(position) {
            taskPortraitPan = Double(position)
        }
        let imprintsURL = supportURL.appendingPathComponent("star-imprints.json")
        if let data = try? Data(contentsOf: imprintsURL),
           let saved = try? JSONDecoder().decode(Set<Int>.self, from: data) {
            starImprints = saved.filter { Self.imprintWords.indices.contains($0) }
        }
        loadSavedSettings()
        if !presets.contains(where: { $0.id == selectedPresetID }) { selectedPresetID = "elysia-origin" }
        if reduceMotion { options.motion = 0 }
        lastOptions = options
        refreshOptions()
        prepareSelectedPresetDeployment()
        showEngineMigrationIfNeeded()
    }

    private func syncOptions() throws {
        guard fm.fileExists(atPath: optionsURL.path) else { return }
        let fresh = try ElysiaOptions.read(from: optionsURL)
        guard fresh != lastOptions else { return }
        options.mergeChanges(from: fresh, since: lastOptions)
        lastOptions = fresh
    }

    func refreshOptions() {
        do { try syncOptions() }
        catch { status = "无法读取 elysia5.json，已保留原文件。\(error.localizedDescription)" }
    }

    func fetchVoices() {
        guard !isBusy else { return }
        isBusy = true
        status = "正在从米哈游获取并校验中文原声…"
        Task {
            defer { isBusy = false }
            do {
                try await VoicePack.install(in: supportURL)
                hasVoicePack = true
                status = "中文原声已就绪。点击「应用主题」载入客户端。"
            } catch {
                status = "未能安装原声。\(error.localizedDescription)"
            }
        }
    }

    func previewSound(_ filename: String) {
        stopSound()
        do {
            let base = VoicePack.files.contains(filename) ? voiceURL : engineURL.appendingPathComponent("assets/elysia-v5")
            let url = base.appendingPathComponent(filename)
            let player = try AVAudioPlayer(contentsOf: url)
            player.volume = Float(options.volume)
            guard player.play() else {
                status = "无法播放 \(filename)，请检查音频输出。"
                return
            }
            sample = player
        } catch {
            status = "无法试听 \(filename)：\(error.localizedDescription)"
        }
    }

    func setPreviewVolume() { sample?.volume = Float(options.volume) }
    func stopSound() {
        sample?.stop()
        sample = nil
    }

    static let imprintWords = [
        "好奇", "真诚", "勇气", "耐心", "信任", "温柔", "想象",
        "慷慨", "自由", "守望", "希望", "珍惜", "爱"
    ]

    func setStarImprints(_ imprints: Set<Int>) {
        do {
            try JSONEncoder().encode(imprints.sorted()).write(
                to: supportURL.appendingPathComponent("star-imprints.json"), options: .atomic)
            starImprints = imprints
        } catch {
            status = "星印保存失败：\(error.localizedDescription)"
        }
    }

    var selectedPreset: ThemePreset {
        presets.first(where: { $0.id == selectedPresetID }) ?? Self.builtInPresets[0]
    }

    static let builtInPresets: [ThemePreset] = [
        ThemePreset(
            id: "elysia-origin",
            name: "始源花海",
            subtitle: "爱莉希雅 · 花与来信",
            artwork: "elysia-v5-back.png",
            video: nil,
            brandSubtitle: "ELYSIA CURATED CODEX",
            tagline: "愿每一次创造，都如飞花般绚丽。",
            statusText: "PERSONAL THEME",
            quote: "MAKE SOMETHING WONDERFUL",
            ribbonText: "ELYSIA",
            sidebarTitle: "Elysia Codex",
            sidebarSubtitle: "始源花海 · Curated Theme",
            polaroidCaption: "Because of you ♡",
            chatHeading: "嗨♪ 欢迎回来，今天想和我聊些什么呢？",
            workHeading: "嗨♪ 今天想和我一起完成什么呢？",
            codexHeading: "嗨，想我了吗？",
            background: "#ffffff",
            panel: "#fffcf6",
            panelAlt: "#f9f4ea",
            accent: "#8c263a",
            accentAlt: "#f1e2d9",
            secondary: "#752035",
            highlight: "#ac2943",
            text: "#332622",
            muted: "#7d6e65",
            line: "#dfd5c6",
            opacity: 0.88,
            brightness: 0.98,
            saturation: 0.94
        ),
        ThemePreset(
            id: "firefly-maid-garden",
            name: "萤火花庭",
            subtitle: "流萤 · 月白女仆花庭",
            artwork: "firefly-maid-garden-hero-v1.png",
            video: "firefly-maid-garden-home-v2.mp4",
            brandSubtitle: "FIREFLY CURATED THEME",
            tagline: "愿微光陪你，把每一个想法温柔地完成。",
            statusText: "FIREFLY THEME",
            quote: "MAY WE MEET AMONG THE STARS",
            ribbonText: "FIREFLY",
            sidebarTitle: "Firefly Codex",
            sidebarSubtitle: "萤火花庭 · Maid Edition",
            polaroidCaption: "For this moment, and the next ✦",
            chatHeading: "想聊些什么？我会陪你，把每句话都好好接住。",
            workHeading: "今天也一起努力吧。你想先完成哪一件事？",
            codexHeading: "把想法告诉我吧。我会陪你，一步一步把它变成现实。",
            background: "#eef8f7",
            panel: "#fbfffe",
            panelAlt: "#e7f5f2",
            accent: "#5abbb5",
            accentAlt: "#9edfd2",
            secondary: "#79b9d6",
            highlight: "#d7a85a",
            text: "#263d45",
            muted: "#6d8589",
            line: "rgba(90, 187, 181, .34)",
            opacity: 0.86,
            brightness: 0.98,
            saturation: 0.90
        )
    ]

    func chooseVideo() {
        let panel = NSOpenPanel()
        panel.title = "选择 MP4 动态壁纸"
        panel.allowedContentTypes = [.mpeg4Movie]
        panel.allowsMultipleSelection = false
        guard panel.runModal() == .OK, let source = panel.url else { return }
        importAsset(source, named: "background-video.mp4") {
            self.videoURL = $0
            self.status = "正在从视频生成聊天页静态画面…"
            do {
                self.posterURL = try self.generatePoster(from: $0)
                self.status = "视频与聊天页静态画面已准备好"
            } catch {
                self.status = "视频已导入，但静态画面生成失败：\(error.localizedDescription)"
            }
        }
    }

    func chooseImage() {
        let panel = NSOpenPanel()
        panel.title = "选择静态壁纸"
        panel.allowedContentTypes = [.png, .jpeg, .webP]
        panel.allowsMultipleSelection = false
        guard panel.runModal() == .OK, let source = panel.url else { return }
        let ext = source.pathExtension.lowercased().isEmpty ? "png" : source.pathExtension.lowercased()
        importAsset(source, named: "background.\(ext)") { self.imageURL = $0 }
    }

    func selectPreset(_ preset: ThemePreset) {
        guard preset.id != selectedPresetID else { return }
        stopSound()
        savedComposition = nil
        selectedPresetID = preset.id
        opacity = preset.opacity
        brightness = preset.brightness
        saturation = preset.saturation
        prepareSelectedPresetDeployment()
        status = "正在预览「\(preset.name)」，应用后保存设置。"
    }

    func importPreset() {
        let panel = NSOpenPanel()
        panel.title = "导入设计主题 JSON"
        panel.allowedContentTypes = [.json]
        panel.allowsMultipleSelection = false
        guard panel.runModal() == .OK, let source = panel.url else { return }
        do {
            let preset = try JSONDecoder().decode(ThemePreset.self, from: Data(contentsOf: source))
            guard !preset.id.isEmpty, !preset.name.isEmpty else { throw CocoaError(.fileReadCorruptFile) }
            try fm.createDirectory(at: presetURL, withIntermediateDirectories: true)
            let destination = presetURL.appendingPathComponent("\(preset.id).json")
            try Data(contentsOf: source).write(to: destination, options: .atomic)
            presets.removeAll(where: { $0.id == preset.id })
            presets.append(preset)
            selectPreset(preset)
        } catch {
            status = "主题文件无法导入：\(error.localizedDescription)"
        }
    }

    func showPresetFolder() {
        try? fm.createDirectory(at: presetURL, withIntermediateDirectories: true)
        NSWorkspace.shared.activateFileViewerSelecting([presetURL])
    }

    func launchSavedTheme() {
        guard fm.isReadableFile(atPath: themeURL.appendingPathComponent("theme.json").path) else {
            status = "请先选择并应用一次主题。"
            NSApp.activate()
            return
        }
        run(script: "start-private-theme.sh", arguments: ["--prompt-restart"], running: "正在打开美化版 Codex…") {
            NSRunningApplication.runningApplications(withBundleIdentifier: "com.openai.codex").first?.activate()
        }
    }

    func prepareElysiaV5() throws {
        if !isElysia { selectPreset(Self.builtInPresets[0]) }
        try writeTheme()
    }

    func applyTheme() {
        guard !isBusy else { return }
        stopSound()
        do {
            try writeTheme()
            run(script: "start-private-theme.sh", arguments: ["--prompt-restart"], running: "正在应用主题…") {
                if self.selectedPresetID == "elysia-origin", self.easterEggs {
                    self.savedComposition = UUID()
                }
            }
        } catch {
            status = "无法保存主题：\(error.localizedDescription)"
        }
    }

    func moveTaskPortrait(to value: Double) {
        let position = Int(value.rounded())
        guard (0...100).contains(position), Double(position) != taskPortraitPan else { return }
        taskPortraitPan = Double(position)
        savedComposition = nil
    }

    func dismissReceipt(_ receipt: UUID) {
        if savedComposition == receipt { savedComposition = nil }
    }

    func pauseTheme() {
        run(script: "pause-private-theme.sh", arguments: [], running: "正在暂停主题…")
    }

    private func showEngineMigrationIfNeeded() {
        let stateURL = supportURL.appendingPathComponent("state.json")
        guard let data = try? Data(contentsOf: stateURL),
              let state = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let runningVersion = state["skinVersion"] as? String,
              let currentVersion = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String,
              runningVersion != currentVersion,
              ((state["injectorPid"] as? NSNumber)?.intValue ?? 0) > 0 else { return }
        status = state["transport"] as? String == "pipe"
            ? "工坊已升级。点「应用主题」并确认重启，即可载入新版样式。"
            : "检测到上一版主题。点「应用主题」可重启客户端，切换到私有连接。"
    }

    func resetVisualSettings() {
        opacity = 0.82
        brightness = 0.78
        blur = 0
        saturation = 1
        taskBackground = true
        particles = false
        status = "已恢复舒适阅读预设，点击“应用主题”生效"
    }

    func showAssetsInFinder() {
        try? fm.createDirectory(at: themeURL, withIntermediateDirectories: true)
        NSWorkspace.shared.activateFileViewerSelecting([themeURL])
    }

    func showAbout() {
        let alert = NSAlert()
        alert.messageText = "小小GPT美化工坊"
        alert.informativeText = "非官方、免费且仅供非商业使用的本地主题工坊。不会修改官方客户端文件或签名。"
        alert.addButton(withTitle: "好")
        alert.runModal()
    }

    private func prepareStarterAssets() throws {
        let defaultImage = themeURL.appendingPathComponent("default-background.png")
        let formerDefaults = [
            engineURL.appendingPathComponent("assets/default-background.png"),
            engineURL.appendingPathComponent("assets/theme-art/elysia-origin-hero.png")
        ]
        let isKnownLegacy = formerDefaults.contains {
            fm.fileExists(atPath: $0.path) && filesHaveSameContents(defaultImage, $0)
        }
        if !fm.fileExists(atPath: defaultImage.path) || isKnownLegacy {
            let source = engineURL.appendingPathComponent("assets/theme-art/\(Self.curatedStarterArtwork)")
            try Data(contentsOf: source, options: .mappedIfSafe).write(to: defaultImage, options: .atomic)
        }
    }

    private func filesHaveSameContents(_ leftURL: URL, _ rightURL: URL) -> Bool {
        guard fm.fileExists(atPath: leftURL.path),
              let left = try? Data(contentsOf: leftURL, options: .mappedIfSafe),
              let right = try? Data(contentsOf: rightURL, options: .mappedIfSafe) else { return false }
        return left == right
    }

    private func loadCustomPresets() {
        try? fm.createDirectory(at: presetURL, withIntermediateDirectories: true)
        guard let files = try? fm.contentsOfDirectory(at: presetURL, includingPropertiesForKeys: nil) else { return }
        for file in files where file.pathExtension.lowercased() == "json" && file.lastPathComponent != "主题设计模板.json" {
            guard let data = try? Data(contentsOf: file),
                  let preset = try? JSONDecoder().decode(ThemePreset.self, from: data) else { continue }
            presets.removeAll(where: { $0.id == preset.id })
            presets.append(preset)
        }
    }

    private func loadSavedSettings() {
        let url = supportURL.appendingPathComponent("preferences.json")
        guard let data = try? Data(contentsOf: url),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        readingPaper = min(1, max(0, object["readingPaper"] as? Double ?? readingPaper))
        reduceTransparency = object["reduceTransparency"] as? Bool ?? reduceTransparency
        reduceMotion = object["reduceMotion"] as? Bool ?? reduceMotion
        easterEggs = object["easterEggs"] as? Bool ?? easterEggs
        opacity = object["opacity"] as? Double ?? opacity
        brightness = object["brightness"] as? Double ?? brightness
        blur = object["blur"] as? Double ?? blur
        saturation = object["saturation"] as? Double ?? saturation
        taskBackground = object["taskBackground"] as? Bool ?? taskBackground
        particles = object["particles"] as? Bool ?? particles
        deploymentMode = DeploymentMode(rawValue: object["deploymentMode"] as? String ?? "") ?? deploymentMode
        selectedPresetID = object["selectedPresetID"] as? String ?? selectedPresetID
    }

    /// Preview from the bundle. Never replace files used by a running
    /// session when merely opening the workshop or switching presets.
    private func prepareSelectedPresetDeployment() {
        imageURL = selectedPreset.artwork.flatMap(bundledOrCustomAsset)
        posterURL = imageURL
        videoURL = selectedPreset.video.flatMap(bundledOrCustomAsset)
        deploymentMode = selectedPreset.video == nil ? .staticImage : .dynamic
        taskBackground = true
    }

    private func deployAsset(_ source: URL?, named name: String) throws {
        guard let source else {
            throw CocoaError(.fileNoSuchFile, userInfo: [NSFilePathErrorKey: name])
        }
        let destination = themeURL.appendingPathComponent(name)
        if !fm.contentsEqual(atPath: source.path, andPath: destination.path) {
            try Data(contentsOf: source, options: .mappedIfSafe).write(to: destination, options: .atomic)
        }
    }

    private func bundledOrCustomAsset(named filename: String) -> URL? {
        let candidates = [
            Bundle.main.resourceURL?.appendingPathComponent("Engine/assets/theme-art/\(filename)"),
            Bundle.main.resourceURL?.appendingPathComponent("StarterAssets/\(filename)"),
            presetURL.appendingPathComponent(filename)
        ].compactMap { $0 }
        return candidates.first(where: { fm.fileExists(atPath: $0.path) })
    }

    private func importAsset(_ source: URL, named filename: String, completion: (URL) -> Void) {
        do {
            try fm.createDirectory(at: themeURL, withIntermediateDirectories: true)
            let destination = themeURL.appendingPathComponent(filename)
            if fm.fileExists(atPath: destination.path) { try fm.removeItem(at: destination) }
            try fm.copyItem(at: source, to: destination)
            completion(destination)
            status = "已导入：\(source.lastPathComponent)"
        } catch {
            status = "导入失败：\(error.localizedDescription)"
        }
    }

    private func generatePoster(from video: URL) throws -> URL {
        let asset = AVURLAsset(url: video)
        let generator = AVAssetImageGenerator(asset: asset)
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: 3840, height: 2160)
        let image = try generator.copyCGImage(at: CMTime(seconds: 1, preferredTimescale: 600), actualTime: nil)
        let bitmap = NSBitmapImageRep(cgImage: image)
        guard let data = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.92]) else {
            throw CocoaError(.fileWriteUnknown)
        }
        let destination = themeURL.appendingPathComponent("video-poster.jpg")
        try data.write(to: destination, options: .atomic)
        return destination
    }

    private func writeTheme() throws {
        try fm.createDirectory(at: themeURL, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let preset = selectedPreset
        if isElysia { try syncOptions() }
        try prepareStarterAssets()
        let image = preset.artwork ?? "default-background.png"
        try deployAsset(imageURL, named: image)
        if let video = preset.video { try deployAsset(videoURL, named: video) }
        try JSONEncoder().encode(Int(taskPortraitPan)).write(
            to: themeURL.appendingPathComponent("task-portrait.json"), options: .atomic)
        if isElysia {
            let encoder = JSONEncoder()
            encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
            try encoder.encode(options).write(to: optionsURL, options: .atomic)
            lastOptions = options
        }
        var theme: [String: Any] = [
            "schemaVersion": 1,
            "id": preset.id,
            "name": preset.name,
            "brandSubtitle": preset.brandSubtitle ?? "CURATED CODEX THEME",
            "tagline": preset.tagline ?? "愿每一次创造，都如飞花般绚丽。",
            "projectPrefix": "选择项目 · ",
            "projectLabel": "选择项目",
            "statusText": preset.statusText ?? "CURATED THEME",
            "quote": preset.quote ?? "MAKE SOMETHING WONDERFUL",
            "ribbonText": preset.ribbonText ?? preset.name.uppercased(),
            "sidebarTitle": preset.sidebarTitle ?? "\(preset.name) Codex",
            "sidebarSubtitle": preset.sidebarSubtitle ?? "Curated Theme",
            "polaroidCaption": preset.polaroidCaption ?? "MAKE SOMETHING WONDERFUL",
            "chatHeading": preset.chatHeading ?? "",
            "workHeading": preset.workHeading ?? "今天想一起完成什么呢？",
            "codexHeading": preset.codexHeading ?? "今天想让代码实现怎样的想法？",
            "image": image,
            "colors": [
                "background": preset.background, "panel": preset.panel, "panelAlt": preset.panelAlt,
                "accent": preset.accent, "accentAlt": preset.accentAlt, "secondary": preset.secondary,
                "highlight": preset.highlight, "text": preset.text, "muted": preset.muted,
                "line": preset.line
            ],
            "effects": [
                "opacity": opacity, "brightness": brightness, "blur": blur,
                "readingPaper": readingPaper, "reduceTransparency": reduceTransparency,
                "reduceMotion": isElysia ? false : reduceMotion, "easterEggs": easterEggs,
                "saturation": saturation,
                "taskBackground": deploymentMode == .dynamic ? true : taskBackground,
                "particles": particles
            ]
        ]
        if deploymentMode == .dynamic, let videoURL, fm.fileExists(atPath: videoURL.path) {
            theme["video"] = videoURL.lastPathComponent
        }
        let themeData = try JSONSerialization.data(withJSONObject: theme, options: [.prettyPrinted, .sortedKeys])
        try themeData.write(to: themeURL.appendingPathComponent("theme.json"), options: .atomic)

        let preferences: [String: Any] = [
            "readingPaper": readingPaper, "reduceTransparency": reduceTransparency,
            "reduceMotion": reduceMotion, "easterEggs": easterEggs,
            "opacity": opacity, "brightness": brightness, "blur": blur,
            "saturation": saturation, "taskBackground": taskBackground, "particles": particles,
            "deploymentMode": deploymentMode.rawValue, "selectedPresetID": selectedPresetID
        ]
        let preferenceData = try JSONSerialization.data(withJSONObject: preferences, options: [.prettyPrinted, .sortedKeys])
        try preferenceData.write(to: supportURL.appendingPathComponent("preferences.json"), options: .atomic)
    }

    private func confirmRestart(onSuccess: (@MainActor () -> Void)?) {
        let alert = NSAlert()
        alert.messageText = "重启 Codex 并应用主题？"
        alert.informativeText = "请先保存工作。重启后，文件访问等权限由官方客户端申请。"
        alert.addButton(withTitle: "取消")
        alert.addButton(withTitle: "重启并应用")
        guard let window = NSApp.windows.first(where: { $0.canBecomeMain }) else {
            isBusy = false
            status = "请打开工坊窗口后重新应用主题"
            return
        }
        status = "等待确认重启 Codex"
        NSApp.activate()
        window.makeKeyAndOrderFront(nil)
        alert.beginSheetModal(for: window) { response in
            self.isBusy = false
            guard response == .alertSecondButtonReturn else {
                self.status = "已取消重启"
                return
            }
            self.run(script: "start-private-theme.sh", arguments: ["--restart-existing"],
                     running: "正在重启并应用主题…", onSuccess: onSuccess)
        }
    }

    private func run(script: String, arguments: [String], running: String, onSuccess: (@MainActor () -> Void)? = nil) {
        guard !isBusy else { return }
        let scriptURL = engineURL.appendingPathComponent("scripts/\(script)")
        guard fm.fileExists(atPath: scriptURL.path) else {
            status = "主题引擎缺失，请重新安装 App"
            return
        }
        isBusy = true
        status = running
        let task = Process()
        let pipe = Pipe()
        task.executableURL = URL(fileURLWithPath: "/bin/bash")
        task.arguments = [scriptURL.path] + arguments
        task.standardOutput = pipe
        task.standardError = pipe
        task.environment = [
            "HOME": fm.homeDirectoryForCurrentUser.path,
            "PATH": "/usr/bin:/bin:/usr/sbin:/sbin",
            "TMPDIR": fm.temporaryDirectory.path,
            "LANG": "en_US.UTF-8"
        ]
        task.terminationHandler = { [weak self] process in
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            let text = String(data: data, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            Task { @MainActor in
                if process.terminationStatus == 75 && arguments == ["--prompt-restart"] {
                    self?.confirmRestart(onSuccess: onSuccess)
                    return
                }
                self?.isBusy = false
                if process.terminationStatus == 0 {
                    onSuccess?()
                    self?.status = text.isEmpty ? "操作完成" : text.components(separatedBy: .newlines).last ?? "操作完成"
                } else {
                    self?.status = text.isEmpty ? "操作没有完成" : text.components(separatedBy: .newlines).last ?? "操作没有完成"
                }
            }
        }
        do { try task.run() }
        catch {
            isBusy = false
            status = "无法启动主题引擎：\(error.localizedDescription)"
        }
    }
}

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&value)
        let red, green, blue: Double
        if cleaned.count == 6 {
            red = Double((value >> 16) & 0xff) / 255
            green = Double((value >> 8) & 0xff) / 255
            blue = Double(value & 0xff) / 255
        } else {
            red = 1; green = 1; blue = 1
        }
        self.init(red: red, green: green, blue: blue)
    }
}

private struct Paper {
    let name: String
    let paper, card, field, fold, ink, text, sub, rule, tone, soft, on: Color

    static let wine = Self(name: "象牙酒红",
        paper: .white, card: Color(hex: "fffcf6"), field: Color(hex: "fffdf9"), fold: Color(hex: "f9f4ea"),
        ink: Color(hex: "332622"), text: Color(hex: "544744"), sub: Color(hex: "7d6e65"), rule: Color(hex: "dfd5c6"),
        tone: Color(hex: "8c263a"), soft: Color(hex: "f1e2d9"), on: Color(hex: "fffbf7"))
    static let blush = Self(name: "瓷白玫瑰",
        paper: .white, card: .white, field: .white, fold: Color(hex: "fdfafb"),
        ink: Color(hex: "39282e"), text: Color(hex: "604852"), sub: Color(hex: "826773"), rule: Color(hex: "eadde2"),
        tone: Color(hex: "b13d69"), soft: Color(hex: "fbe6ee"), on: Color(hex: "fffbf7"))
    static let night = Self(name: "月下蔷薇",
        paper: Color(hex: "1b111e"), card: Color(hex: "30222e"), field: Color(hex: "2d202c"), fold: Color(hex: "221822"),
        ink: Color(hex: "ffefe8"), text: Color(hex: "e8d5d6"), sub: Color(hex: "c1abb1"), rule: Color(hex: "49323f"),
        tone: Color(hex: "ffb3b9"), soft: Color(hex: "462c38"), on: Color(hex: "3c1624"))
}

private enum StudioSection: String, CaseIterable {
    case art = "画稿与纸色"
    case motion = "动效"
    case sound = "声音与问候"
    case reading = "阅读与构图"
}

private enum Portrait: String, CaseIterable {
    case back = "回眸"
    case letter = "来信"
    case firefly = "萤火花庭"

    func filename(night: Bool) -> String {
        switch self {
        case .back: return night ? "elysia-v5-nocturne.png" : "elysia-v5-back.png"
        case .letter: return night ? "elysia-v5-billet.png" : "elysia-v5-letter.png"
        case .firefly: return "firefly-maid-garden-hero-v1.png"
        }
    }
}

struct ContentView: View {
    @EnvironmentObject private var model: ThemeModel
    @Environment(\.colorScheme) private var systemScheme
    @Environment(\.accessibilityReduceTransparency) private var systemSolid
    @Environment(\.accessibilityReduceMotion) private var systemStill
    @State private var section = StudioSection.art
    @State private var showStarSheet = false
    @State private var showPicture = false
    @State private var greetingIndex = 0
    @State private var showResetConfirmation = false
    @State private var lastStar: Int?
    @State private var previewEvent = 0
    @State private var eventGeneration = 0
    @State private var previewFocus = false
    private var previewDark: Bool {
        model.options.mode == "night" || (model.options.mode == "auto" && systemScheme == .dark)
    }
    private var paper: Paper { previewDark ? .night : (model.options.day == "blush" ? .blush : .wine) }
    private var portrait: Portrait {
        guard model.isElysia else { return .firefly }
        return model.options.pic == "letter" ? .letter : .back
    }
    private var still: Bool { systemStill || model.options.motion == 0 || model.options.motion == 3 }
    private var focused: Bool {
        model.isElysia && section != .art && (previewFocus || model.options.motion == 3)
    }

    private static let images: [String: NSImage] = {
        let names = Portrait.allCases.flatMap { [$0.filename(night: false), $0.filename(night: true)] }
        var results = [String: NSImage]()
        for name in Set(names + ["elysia-v5-seal.png"]) {
            if let url = Bundle.main.resourceURL?.appendingPathComponent("Engine/assets/theme-art/\(name)") {
                results[name] = NSImage(contentsOf: url)
            }
        }
        return results
    }()

    private var appVersionLabel: String {
        let info = Bundle.main.infoDictionary ?? [:]
        let version = info["CFBundleShortVersionString"] as? String ?? "5.0"
        let build = info["CFBundleVersion"] as? String ?? "?"
        return "v\(version) · \(build)"
    }

    var body: some View {
        GeometryReader { size in
            HStack(spacing: 0) {
                showcase.frame(width: size.size.width * 0.42)
                paper.rule.frame(width: 1)
                VStack(spacing: 0) {
                    heading
                    ScrollView {
                        controls
                            .frame(maxWidth: 610, alignment: .leading)
                            .padding(.horizontal, 29).padding(.vertical, 22)
                            .frame(maxWidth: .infinity, alignment: .center)
                    }
                    .id(section)
                    footer
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(paper.field)
            }
            .foregroundStyle(paper.ink)
            .tint(paper.tone)
            .environment(\.colorScheme, previewDark ? .dark : .light)
            .ignoresSafeArea(.container, edges: .top)
        }
        .sheet(isPresented: $showStarSheet) {
            starGallery.foregroundStyle(paper.ink).tint(paper.tone)
                .environment(\.colorScheme, previewDark ? .dark : .light)
        }
        .sheet(isPresented: $showPicture) { fullPicture }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            model.refreshOptions()
        }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didResignActiveNotification)) { _ in
            resetPreview()
        }
        .onDisappear { resetPreview() }
        .onChange(of: section) { resetPreview() }
        .onChange(of: model.options.motion) { resetPreview() }
        .onChange(of: model.options.style) { model.stopSound() }
        .onChange(of: model.options.volume) { model.setPreviewVolume() }
        .onChange(of: model.options.voice) { if !model.options.voice { model.stopSound() } }
        .onChange(of: model.options.effects) { if !model.options.effects { model.stopSound() } }
    }

    private func resetPreview() {
        model.stopSound()
        previewFocus = false
        previewEvent = 0
    }

    private var line: some View { paper.rule.frame(height: 1) }
    private func sectionLabel(_ label: String) -> some View {
        Text(label).font(.system(size: 12, weight: .medium)).foregroundStyle(paper.sub)
    }
    private func note(_ text: String) -> some View {
        Text(text).font(.system(size: 12)).lineSpacing(3)
            .foregroundStyle(paper.sub).fixedSize(horizontal: false, vertical: true)
    }
    private func title(_ string: String, size: CGFloat) -> some View {
        Text(string).font(.custom("Songti SC", size: size)).fontWeight(.semibold)
    }

    @ViewBuilder private func image(for picture: Portrait) -> some View {
        if let image = Self.images[picture.filename(night: previewDark)] {
            Image(nsImage: image).resizable().interpolation(.high).accessibilityLabel(picture.rawValue)
        } else {
            Label("找不到「\(picture.rawValue)」画稿", systemImage: "photo.badge.exclamationmark")
        }
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                title("主题工坊", size: 25)
                Spacer()
                Text(appVersionLabel).font(.system(size: 12, design: .serif)).foregroundStyle(paper.sub)
            }
            .padding(.top, 28).padding(.bottom, 9)
            HStack(spacing: 25) {
                ForEach(StudioSection.allCases, id: \.self) { item in
                    let selected = item == section
                    Button {
                        section = item
                    } label: {
                        Text(item.rawValue).font(.system(size: 13, weight: selected ? .semibold : .regular))
                            .foregroundStyle(selected ? paper.tone : paper.sub)
                            .padding(.vertical, 13)
                            .overlay(alignment: .bottom) {
                                if selected { paper.tone.frame(height: 2) }
                            }.contentShape(Rectangle())
                    }
                    .accessibilityAddTraits(selected ? .isSelected : [])
                    .buttonStyle(.plain)
                    .disabled(!model.isElysia && item != .art)
                    .help(model.isElysia || item == .art ? item.rawValue : "切回回眸或来信后，可调整爱莉希雅的设置。")
                }
            }
            line
        }.padding(.horizontal, 29)
    }

    private var showcase: some View {
        VStack(spacing: 0) {
            GeometryReader { proxy in
                let size = proxy.size
                let zoom = section == .reading && !focused
                let pan = (model.taskPortraitPan - 50) / 100
                ZStack(alignment: .top) {
                    paper.paper
                    if !focused {
                        if let artwork = Self.images[portrait.filename(night: previewDark)] {
                            let width = max(size.width * (zoom ? 1.35 : 1), size.height * artwork.size.width / artwork.size.height)
                            Image(nsImage: artwork).resizable().interpolation(.high)
                                .frame(width: width, height: width * artwork.size.height / artwork.size.width)
                                .frame(width: size.width, height: size.height, alignment: .top)
                                .offset(x: zoom ? pan * (width - size.width) : (portrait == .firefly ? -0.19 * (width - size.width) : 0))
                                .accessibilityLabel(portrait.rawValue)
                        } else {
                            Text("暂时无法显示「\(portrait.rawValue)」")
                        }
                    }
                    if section == .reading || focused { readingPreview }
                    if section == .motion && !focused && previewEvent != 0 { motionPreview }
                    if !focused {
                        HStack {
                            Spacer()
                            Button {
                                model.stopSound()
                                showPicture = true
                            } label: {
                                Image(systemName: "arrow.up.left.and.arrow.down.right")
                                    .font(.system(size: 13)).frame(width: 32, height: 32)
                                    .background(paper.card, in: Circle())
                                    .overlay(Circle().strokeBorder(paper.rule))
                            }.buttonStyle(.plain).help("单独看画").accessibilityLabel("单独看画")
                        }.padding(16)
                    }
                }
                .frame(width: size.width, height: size.height).clipped()
            }
            line
            HStack(spacing: 12) {
                title(focused ? "专注" : portrait.rawValue, size: 18).foregroundStyle(paper.tone)
                note(model.isElysia ? paper.name : "流萤 · 月白女仆花庭")
                Spacer()
                swatch(paper.fold)
                swatch(paper.tone)
            }.padding(.horizontal, 25).frame(height: 66).background(paper.fold)
        }
    }

    private func swatch(_ color: Color) -> some View {
        Circle().fill(color).frame(width: 16, height: 16).overlay(Circle().strokeBorder(paper.rule))
    }

    private var fullPicture: some View {
        VStack(spacing: 10) {
            image(for: portrait).scaledToFit()
            HStack {
                title(portrait.rawValue, size: 16)
                Spacer()
                Button("返回工坊") { showPicture = false }.keyboardShortcut(.cancelAction)
            }.padding(.horizontal, 18).padding(.bottom, 12)
        }
        .frame(width: portrait == .firefly ? 755 : 425)
        .background(paper.paper).foregroundStyle(paper.ink).tint(paper.tone)
        .environment(\.colorScheme, previewDark ? .dark : .light)
    }

    @ViewBuilder private var controls: some View {
        switch section {
        case .art: artControls
        case .sound: soundControls
        case .motion: motionControls
        case .reading: readingControls
        }
    }

    private func select(_ picture: Portrait) {
        let id = picture == .firefly ? "firefly-maid-garden" : "elysia-origin"
        if let preset = model.presets.first(where: { $0.id == id }) {
            model.selectPreset(preset)
            if picture != .firefly { model.options.pic = picture == .back ? "back" : "letter" }
        }
    }

    private var artControls: some View {
        VStack(alignment: .leading, spacing: 18) {
            if model.isElysia {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        sectionLabel("纸色")
                        Spacer()
                        Toggle("跟随系统深浅", isOn: Binding(
                            get: { model.options.mode == "auto" },
                            set: { model.options.mode = $0 ? "auto" : (previewDark ? "night" : "day") }
                        )).toggleStyle(.switch).controlSize(.small).font(.system(size: 12))
                    }
                    HStack(spacing: 3) {
                        paperButton(.wine, day: "wine")
                        paperButton(.blush, day: "blush")
                        paperButton(.night, day: nil)
                    }.padding(3).background(paper.fold, in: RoundedRectangle(cornerRadius: 10))
                        .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(paper.rule))
                }
            }
            VStack(alignment: .leading, spacing: 10) {
                sectionLabel("精选画稿")
                HStack(spacing: 10) {
                    ForEach(Portrait.allCases, id: \.self) { picture in
                        pictureButton(picture)
                    }
                }
            }
            HStack(spacing: 14) {
                smallButton("单独看画", icon: "arrow.up.left.and.arrow.down.right") { showPicture = true }
                note("按 Esc 返回工坊。")
            }
            line
            if model.isElysia {
                HStack(spacing: 12) {
                    if let seal = Self.images["elysia-v5-seal.png"] {
                        Image(nsImage: seal).resizable().scaledToFit().frame(width: 34, height: 34)
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        Text("爱莉希雅 · 始源花海").fontWeight(.medium)
                        note("白天与夜晚各有一幅画。日间纸色会为你保留。")
                    }
                }
            } else {
                VStack(alignment: .leading, spacing: 9) {
                    title("流萤 · 萤火花庭", size: 18)
                    note("独立精选主题。首页播放动态画面，任务页切换为静态封面。")
                    note("选择「回眸」或「来信」即可回到爱莉希雅，之前的设置都会保留。")
                }
            }
        }
    }

    private func paperButton(_ colors: Paper, day: String?) -> some View {
        let selected = day == nil ? previewDark : (!previewDark && model.options.day == day)
        return Button {
            if let day { model.options.day = day }
            let night = day == nil
            if model.options.mode != "auto" || night != (systemScheme == .dark) {
                model.options.mode = night ? "night" : "day"
            }
        } label: {
            HStack(spacing: 7) {
                ZStack {
                    Circle().fill(colors.fold)
                    Rectangle().fill(colors.tone).offset(y: 7).rotationEffect(.degrees(-45))
                }.frame(width: 14, height: 14).clipShape(Circle()).overlay(Circle().strokeBorder(paper.rule))
                Text(colors.name).font(.system(size: 12, weight: selected ? .semibold : .regular)).lineLimit(1)
            }
            .frame(maxWidth: .infinity, minHeight: 36)
            .foregroundStyle(selected ? paper.tone : paper.sub)
            .background(selected ? paper.paper : Color.clear, in: RoundedRectangle(cornerRadius: 7))
            .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func pictureButton(_ picture: Portrait) -> some View {
        let chosen = portrait == picture
        return Button { select(picture) } label: {
            VStack(spacing: 0) {
                GeometryReader { geo in
                    image(for: picture).scaledToFill()
                        .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
                        .clipped()
                        .overlay(alignment: .topTrailing) {
                            if chosen {
                                Image(systemName: "checkmark").font(.system(size: 10, weight: .bold))
                                    .foregroundStyle(paper.on).frame(width: 18, height: 18)
                                    .background(paper.tone, in: Circle()).padding(7)
                            }
                        }
                }.frame(height: 101)
                Text(picture.rawValue).font(.system(size: 12, weight: chosen ? .medium : .regular))
                    .frame(maxWidth: .infinity, minHeight: 32)
                    .foregroundStyle(chosen ? paper.tone : paper.text)
                    .background(chosen ? paper.fold : paper.paper)
            }
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .overlay(RoundedRectangle(cornerRadius: 8)
                .strokeBorder(chosen ? paper.tone : paper.rule, lineWidth: chosen ? 1.5 : 1))
        }.buttonStyle(.plain).accessibilityLabel(picture.rawValue)
            .accessibilityAddTraits(chosen ? .isSelected : [])
    }

    private func smallButton(_ label: String, icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label(label, systemImage: icon).font(.system(size: 12, weight: .medium))
                .lineLimit(1).padding(.vertical, 9).padding(.horizontal, 12)
                .background(paper.field, in: RoundedRectangle(cornerRadius: 9))
                .overlay(RoundedRectangle(cornerRadius: 9).strokeBorder(paper.rule))
                .foregroundStyle(paper.text)
        }.buttonStyle(.plain)
    }

    private func options(_ values: [String], selection: Binding<Int>) -> some View {
        HStack(spacing: 3) {
            ForEach(values.indices, id: \.self) { index in
                let selected = selection.wrappedValue == index
                Button { selection.wrappedValue = index } label: {
                    Text(values[index]).font(.system(size: 13, weight: selected ? .semibold : .regular))
                        .frame(maxWidth: .infinity, minHeight: 35)
                        .foregroundStyle(selected ? paper.tone : paper.sub)
                        .background(selected ? paper.paper : Color.clear, in: RoundedRectangle(cornerRadius: 7))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
            }
        }.padding(3).background(paper.fold, in: RoundedRectangle(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(paper.rule))
    }

    private func setting(_ label: String, icon: String, detail: String? = nil, enabled: Binding<Bool>) -> some View {
        HStack(spacing: 13) {
            Image(systemName: icon).frame(width: 19).foregroundStyle(paper.tone)
            VStack(alignment: .leading, spacing: 4) {
                Text(label).font(.system(size: 13, weight: .medium))
                if let detail { note(detail) }
            }
            Spacer()
            Toggle(label, isOn: enabled).toggleStyle(.switch).labelsHidden()
        }
    }

    private func slider(_ label: String, value: Binding<Double>, maximum: Double = 1) -> some View {
        let percent = "\(Int((value.wrappedValue * 100 / maximum).rounded()))%"
        return VStack(spacing: 6) {
            HStack {
                Text(label).fontWeight(.medium)
                Spacer()
                Text(percent).font(.callout.monospacedDigit()).foregroundStyle(paper.sub)
            }
            Slider(value: value, in: 0...maximum) { Text(label) }
                .labelsHidden().accessibilityValue(percent)
        }
    }

    private var motionControls: some View {
        let message = [
            "保留画稿和静态版式，花瓣、旋转和入场动作都会停下。",
            "偶尔几片花瓣。输入时停下，保存书签时落下一枚印记。",
            "问候与完成时，花瓣散开，火漆印轻轻落在信纸上。",
            "收起人物、花瓣和自动声音，给文字留一整页。"
        ]
        return VStack(alignment: .leading, spacing: 17) {
            sectionLabel("动效强度")
            options(["静谧", "轻柔", "绽放", "沉浸"], selection: $model.options.motion)
            note(message[model.options.motion])
            if systemStill { note("系统已开启「减少动态效果」，动画暂停。") }
            line
            Group {
                setting("问候时落瓣", icon: "leaf", enabled: $model.options.petals)
                setting("完成时送花", icon: "camera.macro", enabled: $model.options.reward)
                setting("收藏时落印", icon: "bookmark", enabled: $model.options.stamp)
            }.disabled(still)
            note("输入文字、离开窗口或进入专注阅读时，落瓣都会停止。")
            HStack(spacing: 8) {
                smallButton("看开场", icon: "sunrise") { preview(1) }
                smallButton("看完成", icon: "checkmark") { preview(2) }
                smallButton("看落印", icon: "seal") { preview(3) }
                smallButton(previewFocus ? "返回" : "看专注", icon: "book") {
                    previewEvent = 0
                    previewFocus.toggle()
                }.disabled(model.options.motion == 3)
            }
        }
        .onChange(of: model.options.petals) { previewEvent = 0 }
        .onChange(of: model.options.reward) { previewEvent = 0 }
        .onChange(of: model.options.stamp) { previewEvent = 0 }
    }

    private func preview(_ event: Int) {
        previewFocus = false
        previewEvent = event
        eventGeneration += 1
    }

    private var motionPreview: some View {
        let enabled = [false, model.options.petals, model.options.reward, model.options.stamp][previewEvent]
        let captions = ["", "嗨，想我了吗？", "真棒，夸夸你哦。", "已收藏这一页。"]
        return ZStack(alignment: .bottom) {
            if !still && enabled && previewEvent != 3 {
                Petals(color: paper.tone, count: model.options.motion == 2 ? 11 : 4)
            }
            HStack(spacing: 10) {
                if previewEvent == 3, enabled, let seal = Self.images["elysia-v5-seal.png"] {
                    Image(nsImage: seal).resizable().scaledToFit().frame(width: 36, height: 36)
                        .transition(.scale(scale: 1.4).combined(with: .opacity))
                }
                title(captions[previewEvent], size: 19)
            }
            .padding(17).frame(maxWidth: .infinity)
            .background(paper.card, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(paper.rule))
            .padding(24)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        .id(eventGeneration)
        .task(id: eventGeneration) {
            do { try await Task.sleep(for: .seconds(3)) } catch { return }
            previewEvent = 0
        }.allowsHitTesting(false)
    }

    private var soundControls: some View {
        VStack(alignment: .leading, spacing: 14) {
            setting("自动语音", icon: "waveform", detail: model.options.motion == 3
                    ? "沉浸期间暂停自动播放，仍可手动试听。"
                    : "开始输入或进入专注时，立即停声。", enabled: $model.options.voice)
            options(["中文原声", "只听语气词"], selection: $model.options.style)
            if model.hasVoicePack {
                voiceSample(greeting: true)
                voiceSample(greeting: false)
            } else {
                smallButton("从米哈游获取中文原声", icon: "arrow.down.circle") { model.fetchVoices() }
                    .disabled(model.isBusy)
                note("点击后联网获取两段录音，保存在本机。")
            }
            HStack {
                note("《崩坏3》爱莉希雅 · 中文配音 宴宁")
                Spacer()
                if let url = URL(string: "https://baike.mihoyo.com/bh3/wiki/content/1784/detail") {
                    Link("原声出处 ↗", destination: url).font(.system(size: 12))
                }
            }
            line
            setting("水晶提示音", icon: "music.note", enabled: $model.options.effects)
            HStack(spacing: 10) {
                smallButton("问候", icon: "play.fill") { model.previewSound("hello.wav") }
                smallButton("书签", icon: "play.fill") { model.previewSound("mark.wav") }
                smallButton("完成", icon: "play.fill") { model.previewSound("done.wav") }
                Spacer()
                Button("停止试听") { model.stopSound() }.buttonStyle(.plain).foregroundStyle(paper.tone)
            }
            slider("音量", value: $model.options.volume)
        }
    }

    private func voiceSample(greeting: Bool) -> some View {
        let short = model.options.style == 1
        let filename = greeting ? (short ? "short.wav" : "welcome.mp3") : (short ? "ok.wav" : "finish.wav")
        let label = greeting ? "问候" : "完成"
        let caption = greeting ? (short ? "嗨～" : "嗨，想我了吗？") : (short ? "轻笑" : "真棒，夸夸你哦。")
        return HStack(spacing: 12) {
            Toggle("\(label)时自动播放", isOn: greeting ? $model.options.greet : $model.options.finish)
                .toggleStyle(.switch).controlSize(.small).labelsHidden()
            VStack(alignment: .leading, spacing: 3) {
                Text(label).fontWeight(.medium)
                note(caption)
            }
            Spacer()
            smallButton("试听", icon: "play.fill") { model.previewSound(filename) }
                .accessibilityLabel("试听\(label)")
        }
    }

    private var readingPreview: some View {
        let alpha = previewDark ? 0.84 + model.readingPaper * 0.16 : 0.76 + model.readingPaper * 0.24
        let phrases = ["嗨，想我了吗？", "这一笔，想留下怎样的你？", "愿你的好奇心，一直有回声。"]
        return VStack(alignment: .leading, spacing: 0) {
            Spacer()
            VStack(alignment: .leading, spacing: 12) {
                if focused {
                    title("回到刚才读过的地方", size: 20)
                    note("专注中，声音和动效已暂停。")
                } else if model.easterEggs {
                    Button {
                        greetingIndex = (greetingIndex + 1) % phrases.count
                    } label: {
                        HStack {
                            title(phrases[greetingIndex], size: 18)
                            Spacer()
                            Image(systemName: "diamond").font(.caption)
                        }
                    }.buttonStyle(.plain).accessibilityLabel("翻看下一句问候")
                        .accessibilityValue(phrases[greetingIndex])
                }
                Text("代码已整理，可以一起核对改动。")
                Text("git diff --stat").font(.callout.monospaced())
                    .padding(11).frame(maxWidth: .infinity, alignment: .leading)
                    .background(paper.fold, in: RoundedRectangle(cornerRadius: 7))
            }
            .padding(20).frame(maxWidth: .infinity, alignment: .leading)
            .background(paper.card.opacity(systemSolid || model.reduceTransparency ? 1 : alpha), in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(paper.rule))
            if focused { Spacer() }
        }.padding(22)
    }

    private var readingControls: some View {
        VStack(alignment: .leading, spacing: 18) {
            HStack {
                sectionLabel("任务页预览")
                Spacer()
                Button("恢复默认构图") {
                    model.moveTaskPortrait(to: 50)
                    model.readingPaper = 0.5
                }.buttonStyle(.plain).foregroundStyle(paper.tone)
            }
            slider("人物位置", value: Binding(get: { model.taskPortraitPan },
                   set: { model.moveTaskPortrait(to: $0) }), maximum: 100).disabled(focused)
            slider("阅读底色", value: $model.readingPaper).disabled(systemSolid || model.reduceTransparency)
            setting("实色阅读纸", icon: "book.pages", detail: systemSolid ? "系统已开启「减少透明度」。" : nil,
                    enabled: $model.reduceTransparency)
            line
            setting("角色彩蛋", icon: "sparkles", detail: "在预览的问候上点按，翻看下一句。",
                    enabled: $model.easterEggs)
            if model.easterEggs {
                smallButton("十三枚星印 · \(model.starImprints.count)/13", icon: "sparkles") {
                    lastStar = nil
                    showStarSheet = true
                }
            }
            note("日夜共用构图。星印收藏单独保存在本机。")
        }
    }

    private var footer: some View {
        VStack(spacing: 12) {
            line
            HStack(spacing: 9) {
                if model.isBusy { ProgressView().controlSize(.small) }
                if let receipt = model.savedComposition, model.easterEggs, model.isElysia {
                    title("这次的灵感，替你收好啦。", size: 14).foregroundStyle(paper.tone)
                        .task(id: receipt) {
                            do { try await Task.sleep(for: .seconds(3)) } catch { return }
                            model.dismissReceipt(receipt)
                        }
                } else {
                    Text(model.status).font(.system(size: 12)).foregroundStyle(paper.sub)
                        .lineLimit(2).help(model.status)
                }
                Spacer()
            }.padding(.horizontal, 29)
            HStack(spacing: 13) {
                Button {
                    resetPreview()
                    select(.back)
                    model.options = ElysiaOptions()
                    model.moveTaskPortrait(to: 50)
                    model.readingPaper = 0.5
                    model.reduceTransparency = false
                    model.easterEggs = true
                    model.status = "已恢复预览默认值，应用后保存设置。"
                } label: {
                    Label("恢复预览默认值", systemImage: "arrow.counterclockwise").font(.system(size: 12))
                }.buttonStyle(.plain).foregroundStyle(paper.sub)
                Spacer()
                smallButton("暂停美化", icon: "pause") {
                    resetPreview()
                    model.pauseTheme()
                }.help("暂停并恢复清晰界面")
                Button { model.applyTheme() } label: {
                    Text("应用主题").fontWeight(.semibold).foregroundStyle(paper.on)
                        .padding(.horizontal, 18).frame(height: 37)
                        .background(paper.tone, in: RoundedRectangle(cornerRadius: 9))
                }.buttonStyle(.plain).help("保存配置并应用，首次启用可能需要确认重启 Codex。")
            }.padding(.horizontal, 29).padding(.bottom, 16)
            .disabled(model.isBusy)
        }
    }

    private var starGallery: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("十三枚星印").font(.system(size: 26, weight: .semibold, design: .serif))
                Spacer()
                Button("完成") { showStarSheet = false }.keyboardShortcut(.defaultAction)
            }
            Text(lastStar.map { "刚刚留下了「\(ThemeModel.imprintWords[$0])」。" } ??
                    "点亮一枚星印，把你珍惜的品质留在花海。").foregroundStyle(.secondary)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 8) {
                ForEach(ThemeModel.imprintWords.indices, id: \.self) { index in
                    let lit = model.starImprints.contains(index)
                    Button {
                        if !lit { model.setStarImprints(model.starImprints.union([index])) }
                        if model.starImprints.contains(index) { lastStar = index }
                    } label: {
                        Label(lit ? ThemeModel.imprintWords[index] : "星印 \(index + 1)",
                              systemImage: lit ? "sparkle" : "diamond")
                            .frame(maxWidth: .infinity)
                    }.buttonStyle(.bordered).tint(lit ? paper.tone : paper.sub)
                }
            }
            HStack {
                Text("已收藏 \(model.starImprints.count) / 13").monospacedDigit()
                Spacer()
                Button("重置收藏") { showResetConfirmation = true }
                    .disabled(model.starImprints.isEmpty)
                    .confirmationDialog("清空本机的十三星印收藏？", isPresented: $showResetConfirmation) {
                        Button("清空收藏", role: .destructive) {
                            model.setStarImprints([])
                            lastStar = nil
                        }
                    }
            }
        }.padding(26).frame(width: 515).background(paper.field)
    }

}

/// A single, short gesture. The drawing tree is removed when the preview ends.
private struct Petals: View {
    let color: Color
    let count: Int
    @State private var drop = false

    var body: some View {
        GeometryReader { area in
            ForEach(0..<count, id: \.self) { index in
                let seed = CGFloat(index)
                let start = area.size.width * (0.13 + CGFloat((index * 7) % 11) / 15)
                let drift: CGFloat = index.isMultiple(of: 2) ? 50 : -36
                Ellipse().fill(color.opacity(0.68))
                    .frame(width: 6 + CGFloat(index % 4), height: 14 + CGFloat(index % 6))
                    .rotationEffect(.degrees(drop ? 220 + seed * 20 : 20 + seed * 26))
                    .position(x: start + (drop ? drift : 0), y: drop ? area.size.height + 25 : -20)
                    .animation(.easeInOut(duration: 1.85 + Double(index % 4) * 0.15)
                        .delay(Double(index % 6) * 0.1), value: drop)
            }
        }
        .onAppear { drop = true }
    }
}
