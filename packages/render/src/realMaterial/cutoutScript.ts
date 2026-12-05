export const cutoutSwiftScript = `import Vision
import CoreImage
import AppKit

let arguments = CommandLine.arguments
guard arguments.count == 3, let input = CIImage(contentsOf: URL(fileURLWithPath: arguments[1])) else {
  FileHandle.standardError.write("unreadable-picture".data(using: .utf8)!)
  exit(2)
}
let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: input)
try handler.perform([request])
guard let result = request.results?.first, !result.allInstances.isEmpty else {
  FileHandle.standardError.write("no-subject".data(using: .utf8)!)
  exit(3)
}
let buffer = try result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
let representation = NSBitmapImageRep(ciImage: CIImage(cvPixelBuffer: buffer))
guard let png = representation.representation(using: .png, properties: [:]) else {
  FileHandle.standardError.write("png-failed".data(using: .utf8)!)
  exit(4)
}
try png.write(to: URL(fileURLWithPath: arguments[2]))
`;
