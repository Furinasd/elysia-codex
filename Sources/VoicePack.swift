import AVFoundation
import CryptoKit
import Foundation

enum VoicePack {
    static let folder = "voices-v1"
    static let files = ["welcome.mp3", "finish.wav", "short.wav", "ok.wav"]

    private static func download(_ name: String, digest: String, to file: URL) async throws {
        let url = URL(string: "https://act-upload.mihoyo.com/bh3-wiki/2025/02/04/75216984/" + name)!
        let (data, response) = try await URLSession.shared.data(from: url)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() == digest
        else { throw URLError(.cannotDecodeContentData) }
        try data.write(to: file)
    }

    private static func excerpt(_ file: URL, from start: Double, until end: Double? = nil, to url: URL) throws {
        let source = try AVAudioFile(forReading: file)
        let format = source.processingFormat
        let rate = format.sampleRate
        source.framePosition = AVAudioFramePosition(start * rate)
        let frames = (end.map { AVAudioFramePosition($0 * rate) } ?? source.length) - source.framePosition
        guard frames > 0, let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(frames))
        else { throw CocoaError(.fileReadCorruptFile) }
        try source.read(into: buffer)
        guard buffer.frameLength > 0 else { throw CocoaError(.fileReadCorruptFile) }
        let output = try AVAudioFile(forWriting: url, settings: [
            AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate,
            AVNumberOfChannelsKey: format.channelCount, AVLinearPCMBitDepthKey: 16,
            AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false
        ])
        try output.write(from: buffer)
    }

    static func install(in root: URL) async throws {
        let fm = FileManager.default
        let staging = root.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try fm.createDirectory(at: staging, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: staging) }
        let welcome = staging.appendingPathComponent("welcome.mp3")
        let full = staging.appendingPathComponent("full.mp3")
        try await download("30bf398a0af4a8cdad181228a4397201_7647880488489144072.mp3",
                           digest: "c2a6246f97ceea3415cb98b5a2ebd89a1a39ebd9f44d539a6b0d911d5e37a91d", to: welcome)
        try await download("634ded323ab9d6b97d7aadb93406d97d_7296224592737490983.mp3",
                           digest: "21cfdde5def33c174f4bfd2f9aa9d78504d9783287c974c63b0a332947cb4fd5", to: full)
        try excerpt(welcome, from: 0, until: 0.695, to: staging.appendingPathComponent("short.wav"))
        try excerpt(full, from: 0, until: 0.615, to: staging.appendingPathComponent("ok.wav"))
        try excerpt(full, from: 3.015, to: staging.appendingPathComponent("finish.wav"))
        try fm.removeItem(at: full)
        try fm.moveItem(at: staging, to: root.appendingPathComponent(folder, isDirectory: true))
    }
}
