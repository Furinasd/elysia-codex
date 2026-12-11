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

@main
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
                .frame(minWidth: 820, minHeight: 760)
        }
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
    @Published var opacity = 0.82
    @Published var brightness = 0.78
    @Published var blur = 0.0
    @Published var saturation = 1.0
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
    @Published var status = "准备就绪"
    @Published var isBusy = false
    private let fm = FileManager.default
    private let supportURL: URL
    private var themeURL: URL { supportURL.appendingPathComponent("theme", isDirectory: true) }
    private var presetURL: URL { supportURL.appendingPathComponent("presets", isDirectory: true) }
    private var engineURL: URL {
        Bundle.main.resourceURL!.appendingPathComponent("Engine", isDirectory: true)
    }
    private static let curatedStarterArtwork = "elysia-origin-hero.png"
    init(supportURL: URL = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/QingyuThemeStudio", isDirectory: true)) {
        self.supportURL = supportURL
        prepareStarterAssets()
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
        prepareSelectedPresetDeployment()
        showEngineMigrationIfNeeded()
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
            subtitle: "爱莉希雅 · 晨光水晶花庭",
            artwork: "elysia-origin-hero.png",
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
            codexHeading: "今天想让代码绽放出怎样的奇迹呢？",
            background: "#f6f7ff",
            panel: "#fffaff",
            panelAlt: "#eefbff",
            accent: "#f36eae",
            accentAlt: "#ffc4df",
            secondary: "#75d5e8",
            highlight: "#9b78dc",
            text: "#24334a",
            muted: "#76839a",
            line: "rgba(117, 213, 232, .32)",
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
        savedComposition = nil
        selectedPresetID = preset.id
        opacity = preset.opacity
        brightness = preset.brightness
        saturation = preset.saturation
        if let artwork = preset.artwork {
            if let source = bundledOrCustomAsset(named: artwork) {
                let destination = themeURL.appendingPathComponent(artwork)
                do {
                    if fm.fileExists(atPath: destination.path) { try fm.removeItem(at: destination) }
                    try fm.copyItem(at: source, to: destination)
                    imageURL = destination
                    posterURL = destination
                    taskBackground = true
                } catch {
                    status = "主题图片无法准备：\(error.localizedDescription)"
                    return
                }
            }
        }
        if let video = preset.video, let source = bundledOrCustomAsset(named: video) {
            let destination = themeURL.appendingPathComponent(video)
            do {
                if fm.fileExists(atPath: destination.path) { try fm.removeItem(at: destination) }
                try fm.copyItem(at: source, to: destination)
                videoURL = destination
                deploymentMode = .dynamic
                taskBackground = true
            } catch {
                status = "主题动态封面无法准备：\(error.localizedDescription)"
                return
            }
        } else {
            videoURL = nil
            deploymentMode = .staticImage
        }
        status = "已选择“\(preset.name)”，点击“应用主题”部署"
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

    func applyTheme() {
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
        do {
            try JSONEncoder().encode(position).write(to: themeURL.appendingPathComponent("task-portrait.json"), options: .atomic)
            taskPortraitPan = Double(position)
            savedComposition = nil
        } catch {
            status = "人物位置保存失败：\(error.localizedDescription)"
        }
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

    private func prepareStarterAssets() {
        try? fm.createDirectory(at: themeURL, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let defaultImage = themeURL.appendingPathComponent("default-background.png")
        let bundledLegacy = Bundle.main.resourceURL?.appendingPathComponent("Engine/assets/default-background.png")
        let bundledCurated = Bundle.main.resourceURL?.appendingPathComponent(
            "Engine/assets/theme-art/\(Self.curatedStarterArtwork)"
        )

        do {
            if let bundledCurated, fm.fileExists(atPath: bundledCurated.path) {
                let isMissing = !fm.fileExists(atPath: defaultImage.path)
                let isKnownLegacy = bundledLegacy.map {
                    fm.fileExists(atPath: $0.path) && filesHaveSameContents(defaultImage, $0)
                } ?? false
                if isMissing || isKnownLegacy {
                    let data = try Data(contentsOf: bundledCurated, options: .mappedIfSafe)
                    try data.write(to: defaultImage, options: .atomic)
                    if isKnownLegacy { status = "已把旧默认背景更新为始源花海" }
                }
            } else if !fm.fileExists(atPath: defaultImage.path), let bundledLegacy {
                try fm.copyItem(at: bundledLegacy, to: defaultImage)
                status = "内置始源花海背景缺失，已使用安全备用图"
            }
        } catch {
            status = "默认主题背景无法准备：\(error.localizedDescription)"
        }
        imageURL = defaultImage

        let localVideo = themeURL.appendingPathComponent("background-video.mp4")
        if fm.fileExists(atPath: localVideo.path) { videoURL = localVideo }
        let poster = themeURL.appendingPathComponent("video-poster.jpg")
        if fm.fileExists(atPath: poster.path) {
            posterURL = poster
        } else if fm.fileExists(atPath: localVideo.path) {
            posterURL = try? generatePoster(from: localVideo)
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
        if deploymentMode == .dynamic { taskBackground = true }
        if let artwork = selectedPreset.artwork {
            let savedArtwork = themeURL.appendingPathComponent(artwork)
            if fm.fileExists(atPath: savedArtwork.path) {
                imageURL = savedArtwork
                posterURL = savedArtwork
            }
        }
        if let video = selectedPreset.video {
            let savedVideo = themeURL.appendingPathComponent(video)
            if fm.fileExists(atPath: savedVideo.path) { videoURL = savedVideo }
        }
    }

    /// Curated presets own their complete deployment identity. Reconcile stale
    /// saved mode/video state on launch so a former dynamic preset cannot leak
    /// its wallpaper into a preset that is intentionally static.
    private func prepareSelectedPresetDeployment() {
        let preset = selectedPreset
        if let artwork = preset.artwork,
           let source = bundledOrCustomAsset(named: artwork) {
            let destination = themeURL.appendingPathComponent(artwork)
            do {
                if source.standardizedFileURL != destination.standardizedFileURL,
                   (!fm.fileExists(atPath: destination.path) ||
                    !fm.contentsEqual(atPath: source.path, andPath: destination.path)) {
                    if fm.fileExists(atPath: destination.path) { try fm.removeItem(at: destination) }
                    try fm.copyItem(at: source, to: destination)
                }
                imageURL = destination
                posterURL = destination
            } catch {
                status = "主题图片无法准备：\(error.localizedDescription)"
            }
        }

        guard let video = preset.video,
              let source = bundledOrCustomAsset(named: video) else {
            videoURL = nil
            deploymentMode = .staticImage
            taskBackground = true
            return
        }

        let destination = themeURL.appendingPathComponent(video)
        do {
            if source.standardizedFileURL != destination.standardizedFileURL,
               (!fm.fileExists(atPath: destination.path) ||
                !fm.contentsEqual(atPath: source.path, andPath: destination.path)) {
                if fm.fileExists(atPath: destination.path) { try fm.removeItem(at: destination) }
                try fm.copyItem(at: source, to: destination)
            }
            videoURL = destination
            deploymentMode = .dynamic
            taskBackground = true
        } catch {
            status = "主题动态封面无法准备：\(error.localizedDescription)"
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
        let preferredImage = deploymentMode == .dynamic ? (posterURL ?? imageURL) : imageURL
        var image = preferredImage?.lastPathComponent ?? "default-background.png"
        if !fm.fileExists(atPath: themeURL.appendingPathComponent(image).path) { image = "default-background.png" }
        let preset = selectedPreset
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
                "reduceMotion": reduceMotion, "easterEggs": easterEggs,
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

struct ContentView: View {
    @EnvironmentObject private var model: ThemeModel
    @Environment(\.colorScheme) private var systemScheme
    @Environment(\.accessibilityReduceTransparency) private var systemSolid
    @Environment(\.accessibilityReduceMotion) private var systemStill
    @State private var previewScheme = "跟随系统"
    @State private var showStarSheet = false
    @State private var greetingIndex = 0
    @State private var showResetConfirmation = false
    @State private var lastStar: Int?
    private var previewDark: Bool {
        previewScheme == "深色" || (previewScheme == "跟随系统" && systemScheme == .dark)
    }

    private var canvas: LinearGradient {
        let colors = systemScheme == .dark ? ["#344150", "#393446", "#503949"] :
            ["#d2e6ec", "#e8dfed", "#f1dce8"]
        return LinearGradient(colors: colors.map(Color.init(hex:)), startPoint: .topLeading, endPoint: .bottomTrailing)
    }

    private var appVersionLabel: String {
        let info = Bundle.main.infoDictionary ?? [:]
        let version = info["CFBundleShortVersionString"] as? String ?? "?"
        let build = info["CFBundleVersion"] as? String ?? "?"
        return "v\(version)（构建 \(build)）"
    }

    var body: some View {
        ZStack {
            canvas.ignoresSafeArea()
            ScrollView {
                VStack(spacing: 18) {
                    header
                    curatedPreview
                    if model.selectedPresetID == "elysia-origin" { readingControls }
                    themeLibrary
                    statusCard
                }
                .padding(24)
            }
        }
        .sheet(isPresented: $showStarSheet) { starGallery }
    }

    private static let previewArtwork: [String: NSImage] = {
        var images: [String: NSImage] = [:]
        for name in ThemeModel.builtInPresets.compactMap(\.artwork) {
            let url = Bundle.main.resourceURL?.appendingPathComponent("Engine/assets/theme-art/\(name)")
            images[name] = url.flatMap { NSImage(contentsOf: $0) }
        }
        return images
    }()

    private var curatedPreview: some View {
        let preset = model.selectedPreset
        let presetIndex = (model.presets.firstIndex(where: { $0.id == preset.id }) ?? 0) + 1
        return ZStack(alignment: .leading) {
            if let artworkName = preset.artwork, let artwork = Self.previewArtwork[artworkName] {
                GeometryReader { geometry in
                    if preset.id == "elysia-origin" {
                        let width = geometry.size.width
                        let imageWidth = max(width * 1.22, geometry.size.height * 1.78)
                        Image(nsImage: artwork)
                            .resizable()
                            .frame(width: imageWidth, height: imageWidth * artwork.size.height / artwork.size.width)
                            .offset(x: (width - imageWidth) * (1 - model.taskPortraitPan / 100))
                    } else {
                        Image(nsImage: artwork).resizable().scaledToFill()
                            .frame(width: geometry.size.width, height: geometry.size.height)
                    }
                }
                .clipped()
            }
            if preset.id == "elysia-origin" {
                (previewDark ? Color(hex: "#36274e").opacity(0.30) : Color(hex: "#fbf6ff").opacity(0.40))
                VStack(alignment: .leading, spacing: 12) {
                    if model.easterEggs {
                        let greetings = ["今天，想让什么绽放呢？", "这一笔，想留下怎样的你？", "愿你的好奇心，一直有回声。"]
                        Button {
                            greetingIndex = (greetingIndex + 1) % greetings.count
                        } label: {
                            HStack {
                                Text(greetings[greetingIndex]).font(.system(size: 19, weight: .semibold, design: .serif))
                                Image(systemName: "diamond").font(.caption)
                            }.padding(.horizontal, 9).padding(.vertical, 3)
                                .background(previewPaper, in: Capsule())
                        }.buttonStyle(.plain).accessibilityLabel("翻看下一句问候")
                            .accessibilityValue(greetings[greetingIndex])
                    } else {
                        Text("始源花海").font(.system(size: 22, weight: .semibold, design: .serif))
                            .padding(.horizontal, 8).background(previewPaper, in: Capsule())
                    }
                    VStack(alignment: .leading, spacing: 6) {
                        Text("代码已整理，可以一起核对改动。").font(.callout)
                        Text("git diff --stat").font(.caption.monospaced())
                    }.padding(10)
                    .background(previewPaper, in: RoundedRectangle(cornerRadius: 9))
                    .overlay(alignment: .leading) {
                        Capsule().fill(Color(hex: previewDark ? "#93bac6" : "#708e9b"))
                            .frame(width: 2).padding(.vertical, 4)
                    }
                    Text("和 Codex 一起工作").font(.caption)
                        .padding(.vertical, 5).padding(.horizontal, 10)
                        .background(previewPaper, in: Capsule())
                }.foregroundStyle(Color(hex: previewDark ? "#f7f1f9" : "#34465c")).padding(.leading, 24)
            } else {
                LinearGradient(colors: [.white.opacity(0.94), .white.opacity(0.48), .clear], startPoint: .leading, endPoint: .trailing)
                VStack(alignment: .leading, spacing: 9) {
                    Text(String(format: "CURATED THEME %02d", presetIndex)).font(.caption2.weight(.bold)).tracking(2.1)
                    Text(preset.name).font(.system(size: 34, weight: .bold, design: .serif))
                    Text(preset.subtitle).font(.headline)
                    Text("动态首页 · 静态任务封面").font(.callout)
                }.foregroundStyle(Color(hex: preset.text)).padding(.leading, 34)
            }
        }
        .frame(height: 238)
        .clipShape(RoundedRectangle(cornerRadius: 24))
        .overlay(RoundedRectangle(cornerRadius: 24).stroke(Color(hex: preset.secondary).opacity(0.55)))
        .shadow(color: Color(hex: preset.accent).opacity(0.18), radius: 24, y: 10)
    }

    private var previewPaper: Color {
        let alpha = previewDark ? 0.84 + model.readingPaper * 0.16 : 0.76 + model.readingPaper * 0.24
        return Color(hex: previewDark ? "#252731" : "#fcfaf9")
            .opacity(systemSolid || model.reduceTransparency ? 1 : alpha)
    }

    private var readingControls: some View {
        card(title: "阅读与构图", icon: "book.pages") {
            HStack {
                Picker("预览外观", selection: $previewScheme) {
                    ForEach(["跟随系统", "浅色", "深色"], id: \.self) { Text($0) }
                }.pickerStyle(.segmented).frame(maxWidth: 340)
                Spacer()
                Button("恢复默认构图") {
                    model.moveTaskPortrait(to: 50)
                    model.readingPaper = 0.5
                }
            }
            slider("任务页人物位置", value: Binding(get: { model.taskPortraitPan },
                set: { model.moveTaskPortrait(to: $0) }), range: 0...100, format: "%.0f%%", multiplier: 1)
            slider("阅读底色", value: $model.readingPaper, range: 0...1, format: "%.0f%%", multiplier: 100)
            HStack(spacing: 18) {
                Toggle("实色阅读纸", isOn: $model.reduceTransparency)
                Toggle("静止动效", isOn: $model.reduceMotion)
                Toggle("角色彩蛋", isOn: $model.easterEggs)
            }
            Text("人物位置实时保存，深浅共用。阅读底色与彩蛋随「应用主题」保存，辅助显示偏好优先。")
                .font(.caption).foregroundStyle(.secondary)
            if model.easterEggs {
                Button {
                    lastStar = nil
                    showStarSheet = true
                } label: {
                    Label("十三枚星印 · \(model.starImprints.count)/13", systemImage: "sparkles")
                }
            }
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
                    }.buttonStyle(.bordered).tint(lit ? .pink : .secondary)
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
        }.padding(26).frame(width: 515).background(canvas)
    }

    private var deploymentBar: some View {
        HStack(spacing: 16) {
            VStack(alignment: .leading, spacing: 3) {
                Text("部署方式").font(.headline)
                Text(model.deploymentMode == .dynamic ? "首页播放视频，聊天页使用自动截取的静态画面" : "首页和聊天页都使用静态图片")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            Picker("部署方式", selection: $model.deploymentMode) {
                ForEach(DeploymentMode.allCases) { mode in Text(mode.rawValue).tag(mode) }
            }
            .pickerStyle(.segmented).frame(width: 270)
        }
        .padding(16).background(.black.opacity(0.18), in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.10)))
    }

    private var themeLibrary: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label("精选主题", systemImage: "seal.fill").font(.headline)
                Spacer()
                Label("DIY 模块暂未开放", systemImage: "lock.fill")
                    .font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            }
            ScrollView(.horizontal, showsIndicators: false) {
              HStack(spacing: 12) {
                ForEach(model.presets) { preset in
                    Button { model.selectPreset(preset) } label: {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack(spacing: 6) {
                                Circle().fill(Color(hex: preset.accent)).frame(width: 18, height: 18)
                                Circle().fill(Color(hex: preset.secondary)).frame(width: 18, height: 18)
                                Circle().fill(Color(hex: preset.highlight)).frame(width: 18, height: 18)
                                Spacer()
                                if model.selectedPresetID == preset.id {
                                    Image(systemName: "checkmark.circle.fill").foregroundStyle(Color(hex: preset.accent))
                                }
                            }
                            Text(preset.name).font(.subheadline.weight(.bold)).foregroundStyle(Color(hex: preset.text))
                            Text(preset.subtitle).font(.caption2).foregroundStyle(Color(hex: preset.muted)).lineLimit(1)
                        }
                        .padding(13).frame(width: 238, alignment: .leading)
                        .background(LinearGradient(colors: [Color(hex: preset.background), Color(hex: preset.panelAlt)], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 15))
                        .overlay(RoundedRectangle(cornerRadius: 15).stroke(model.selectedPresetID == preset.id ? Color(hex: preset.accent) : .white.opacity(0.09), lineWidth: model.selectedPresetID == preset.id ? 2 : 1))
                    }.buttonStyle(.plain)
                }
              }
            }
        }
    }

    private var header: some View {
        HStack(spacing: 14) {
            Image(nsImage: NSApplication.shared.applicationIconImage)
                .resizable()
                .scaledToFill()
                .frame(width: 58, height: 58)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .shadow(color: .pink.opacity(0.45), radius: 18)
            VStack(alignment: .leading, spacing: 4) {
                HStack(alignment: .firstTextBaseline, spacing: 9) {
                    Text("小小GPT美化工坊").font(.system(size: 28, weight: .bold, design: .rounded))
                    Text(appVersionLabel)
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(.white.opacity(0.08), in: Capsule())
                }
                Text("非官方 · 免费非商业 · 精选主题一键应用").foregroundStyle(.secondary)
            }
            Spacer()
            Label("不修改官方程序", systemImage: "checkmark.shield.fill")
                .font(.callout.weight(.semibold)).foregroundStyle(Color(hex: systemScheme == .dark ? "#bfffd3" : "#27604c"))
        }
    }

    private var mediaCard: some View {
        card(title: "壁纸素材", icon: "photo.on.rectangle.angled") {
            VStack(alignment: .leading, spacing: 13) {
                assetRow(title: "动态壁纸", value: model.videoURL?.lastPathComponent ?? "尚未选择", icon: "film") { model.chooseVideo() }
                assetRow(title: "静态壁纸", value: model.imageURL?.lastPathComponent ?? "默认壁纸", icon: "photo") { model.chooseImage() }
                HStack(spacing: 10) {
                    Image(systemName: "rectangle.inset.filled.and.person.filled").frame(width: 24).foregroundStyle(.pink)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("视频聊天页画面").font(.subheadline.weight(.semibold))
                        Text(model.posterURL?.lastPathComponent ?? "导入视频后自动生成").font(.caption).foregroundStyle(.white.opacity(0.5))
                    }
                    Spacer()
                    Image(systemName: model.posterURL == nil ? "clock" : "checkmark.circle.fill").foregroundStyle(model.posterURL == nil ? .yellow : .green)
                }
                Divider().overlay(.white.opacity(0.12))
                Label(model.deploymentMode == .dynamic ? "MP4 保留原始分辨率；聊天页自动改用视频静态画面。" : "静态图片会同时适配首页和聊天页面。", systemImage: "eye.fill")
                    .font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                Button("在访达中查看素材库") { model.showAssetsInFinder() }
                    .buttonStyle(.bordered)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private var controlsCard: some View {
        card(title: "视觉适配", icon: "slider.horizontal.3") {
            VStack(spacing: 12) {
                slider("透明度", value: $model.opacity, range: 0.15...1, format: "%.0f%%", multiplier: 100)
                slider("亮度", value: $model.brightness, range: 0.3...1.4, format: "%.0f%%", multiplier: 100)
                slider("模糊", value: $model.blur, range: 0...24, format: "%.0f px")
                slider("饱和度", value: $model.saturation, range: 0...2, format: "%.0f%%", multiplier: 100)
                Divider().overlay(.white.opacity(0.12))
                Toggle(model.deploymentMode == .dynamic ? "聊天页静态画面（动态模式必选）" : "聊天页显示静态背景", isOn: $model.taskBackground)
                    .disabled(model.deploymentMode == .dynamic)
                Toggle("显示漂浮粒子装饰", isOn: $model.particles)
                Button("恢复舒适阅读预设") { model.resetVisualSettings() }.buttonStyle(.plain).foregroundStyle(.pink)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private var statusCard: some View {
        VStack(spacing: 14) {
            if let receipt = model.savedComposition, model.easterEggs, model.selectedPresetID == "elysia-origin" {
                HStack {
                    Text("这次的灵感，替你收好啦。").font(.system(.body, design: .serif))
                    Spacer()
                    Text("Elysia　◇").italic()
                }
                .foregroundStyle(Color(hex: systemScheme == .dark ? "#f6c6e0" : "#834369"))
                .transition(.opacity)
                .task(id: receipt) {
                    do { try await Task.sleep(for: .seconds(3)) } catch { return }
                    model.dismissReceipt(receipt)
                }
            }
            HStack {
                ProgressView().controlSize(.small).opacity(model.isBusy ? 1 : 0)
                Text(model.status).font(.callout).foregroundStyle(.secondary).lineLimit(2)
                Spacer()
            }
            HStack(spacing: 12) {
                Button { model.applyTheme() } label: { Label("应用主题", systemImage: "wand.and.stars") }
                    .buttonStyle(PinkButtonStyle()).disabled(model.isBusy)
                Button { model.pauseTheme() } label: { Label("暂停并恢复清晰界面", systemImage: "pause.circle") }
                    .buttonStyle(.bordered).controlSize(.large).disabled(model.isBusy)
                Spacer()
                Text("首次启用可能需要确认重启 Codex").font(.caption).foregroundStyle(.secondary)
            }
        }
        .animation(systemStill || model.reduceMotion ? nil : .easeOut(duration: 0.18), value: model.savedComposition)
        .padding(18).background(Color.primary.opacity(0.055), in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.10)))
    }

    private func card<Content: View>(title: String, icon: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 15) {
            Label(title, systemImage: icon).font(.headline)
            content()
        }
        .padding(18).background(.white.opacity(0.075), in: RoundedRectangle(cornerRadius: 20))
        .overlay(RoundedRectangle(cornerRadius: 20).stroke(.white.opacity(0.11)))
    }

    private func assetRow(title: String, value: String, icon: String, action: @escaping () -> Void) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon).frame(width: 24).foregroundStyle(.pink)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.subheadline.weight(.semibold))
                Text(value).font(.caption).foregroundStyle(.white.opacity(0.5)).lineLimit(1)
            }
            Spacer()
            Button("选择", action: action).buttonStyle(.bordered)
        }
    }

    private func slider(_ title: String, value: Binding<Double>, range: ClosedRange<Double>, format: String, multiplier: Double = 1) -> some View {
        VStack(spacing: 4) {
            HStack { Text(title).font(.subheadline); Spacer(); Text(String(format: format, value.wrappedValue * multiplier)).font(.caption.monospacedDigit()).foregroundStyle(.secondary) }
            Slider(value: value, in: range) { Text(title) }.labelsHidden().accessibilityValue(String(format: format, value.wrappedValue * multiplier)).tint(.pink)
        }
    }
}

struct PinkButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .padding(.horizontal, 22).padding(.vertical, 11)
            .background(LinearGradient(colors: [Color(red: 1, green: 0.42, blue: 0.72), Color(red: 0.68, green: 0.36, blue: 0.95)], startPoint: .leading, endPoint: .trailing), in: Capsule())
            .foregroundStyle(.white)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .shadow(color: .pink.opacity(0.28), radius: 10, y: 4)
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
