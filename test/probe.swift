import AVFoundation
let base = CommandLine.arguments[1]
for f in ["1-the-big-picture","2-power","3-fuel","4-oil","5-cooling","6-the-whole-engine-running"] {
  let a = AVURLAsset(url: base.hasPrefix("http") ? URL(string: base + f + ".mp4")! : URL(fileURLWithPath: base + f + ".mp4")); let g = DispatchSemaphore(value: 0)
  a.loadValuesAsynchronously(forKeys: ["playable", "tracks", "duration"]) { g.signal() }; g.wait(); var e: NSError?; let st = a.statusOfValue(forKey: "playable", error: &e)
  print(f, "playable", a.isPlayable, "tracks", a.tracks.count, "seconds", Int(CMTimeGetSeconds(a.duration)), st.rawValue, e.map { "\($0)" } ?? "")
}
