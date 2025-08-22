import React, { useState, useRef } from "react";
import {
  Upload,
  Download,
  Settings,
  Play,
  FileImage,
  Loader2,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const VideoCompositeApp = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  // Processing parameters
  const [params, setParams] = useState({
    mode: "lighten",
    alpha: 0.1,
    frame_skip: 1,
    decay: 0.95,
  });

  const fileInputRef = useRef(null);
  const downloadLinkRef = useRef(null);

  const blendModes = [
    {
      value: "lighten",
      label: "Lighten",
      description: "Keep the brightest pixels from all frames",
    },
    {
      value: "screen",
      label: "Screen",
      description: "Blend frames using screen mode",
    },
    {
      value: "overlay",
      label: "Overlay",
      description: "Alpha blend frames together",
    },
    { value: "add", label: "Add", description: "Add frame values together" },
    {
      value: "difference",
      label: "Difference",
      description: "Show differences from base frame",
    },
    {
      value: "trails",
      label: "Motion Trails",
      description: "Create motion trail effects",
    },
  ];

  const supportedFormats = ["MP4", "AVI", "MOV", "MKV", "FLV", "WMV", "WEBM"];

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setError("");
      setSuccess("");
      setResultImage(null);

      // Create preview URL for video
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("video/")) {
        setSelectedFile(file);
        setError("");
        setSuccess("");
        setResultImage(null);

        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        setError("Please select a valid video file");
      }
    }
  };

  const handleParamChange = (key, value) => {
    setParams((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const processVideo = async () => {
    if (!selectedFile) {
      setError("Please select a video file first");
      return;
    }

    setIsProcessing(true);
    setError("");
    setSuccess("");
    setResultImage(null);

    const formData = new FormData();
    formData.append("video", selectedFile);
    formData.append("mode", params.mode);
    formData.append("alpha", params.alpha.toString());
    formData.append("frame_skip", params.frame_skip.toString());
    formData.append("decay", params.decay.toString());

    try {
      const response = await fetch(
        "https://vid2img-backend.onrender.com/api/process",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Processing failed");
      }

      const result = await response.json();

      if (result.success) {
        setResultImage(`data:image/jpeg;base64,${result.image}`);
        setSuccess("Video processed successfully!");
      } else {
        throw new Error(result.error || "Unknown error occurred");
      }
    } catch (err) {
      setError(
        err.message ||
          "Failed to process video. Make sure the Flask server is running on localhost:5000"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = () => {
    if (!resultImage) return;

    // Create download link
    const link = document.createElement("a");
    link.href = resultImage;
    link.download = `composite_${params.mode}_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetApp = () => {
    setSelectedFile(null);
    setResultImage(null);
    setError("");
    setSuccess("");
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Video Composite Generator
          </h1>
          <p className="text-gray-600">
            Create stunning composite images from your videos using various
            blend modes
          </p>
        </div>

        <div className="flex-col">
          {/* Left Column - Upload and Settings */}
          <div className="space-y-6">
            {/* File Upload Area */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Upload className="mr-2" size={20} />
                Upload Video
              </h2>

              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? (
                  <div className="space-y-2">
                    <Play className="mx-auto text-green-500" size={48} />
                    <p className="font-medium text-gray-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      Size: {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                    <p className="text-xs text-gray-400">
                      Videos longer than 10 seconds will be automatically
                      clipped
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto text-gray-400" size={48} />
                    <p className="text-gray-600">
                      <span className="font-medium">Click to upload</span> or
                      drag and drop
                    </p>
                    <p className="text-sm text-gray-500">
                      Supported: {supportedFormats.join(", ")}
                    </p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {selectedFile && (
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={resetApp}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Video Preview */}
            {previewUrl && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Preview</h3>
                <video
                  src={previewUrl}
                  controls
                  className="w-full rounded-lg max-h-48 object-contain bg-gray-100"
                >
                  Your browser does not support video playback.
                </video>
              </div>
            )}

            {/* Settings */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center">
                  <Settings className="mr-2" size={20} />
                  Processing Settings
                </h2>
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  {showSettings ? "Hide" : "Show"} Advanced
                </button>
              </div>

              <div className="space-y-4">
                {/* Blend Mode */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Blend Mode
                  </label>
                  <select
                    value={params.mode}
                    onChange={(e) => handleParamChange("mode", e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {blendModes.map((mode) => (
                      <option key={mode.value} value={mode.value}>
                        {mode.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {
                      blendModes.find((m) => m.value === params.mode)
                        ?.description
                    }
                  </p>
                </div>

                {showSettings && (
                  <>
                    {/* Alpha for overlay/add modes */}
                    {(params.mode === "overlay" || params.mode === "add") && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Alpha: {params.alpha}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={params.alpha}
                          onChange={(e) =>
                            handleParamChange(
                              "alpha",
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0.0</span>
                          <span>1.0</span>
                        </div>
                      </div>
                    )}

                    {/* Decay for trails mode */}
                    {params.mode === "trails" && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Decay Factor: {params.decay}
                        </label>
                        <input
                          type="range"
                          min="0.8"
                          max="0.99"
                          step="0.01"
                          value={params.decay}
                          onChange={(e) =>
                            handleParamChange(
                              "decay",
                              parseFloat(e.target.value)
                            )
                          }
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0.8</span>
                          <span>0.99</span>
                        </div>
                      </div>
                    )}

                    {/* Frame Skip */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Frame Skip: {params.frame_skip}
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={params.frame_skip}
                        onChange={(e) =>
                          handleParamChange(
                            "frame_skip",
                            parseInt(e.target.value)
                          )
                        }
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>Every frame</span>
                        <span>Every 10th frame</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Higher values process faster but may miss motion
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Process Button */}
              <button
                onClick={processVideo}
                disabled={!selectedFile || isProcessing}
                className="w-full mt-6 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="animate-spin mr-2" size={20} />
                    Processing...
                  </>
                ) : (
                  <>
                    <FileImage className="mr-2" size={20} />
                    Generate Composite
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column - Results */}
          <div className="space-y-6">
            {/* Status Messages */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                <AlertCircle className="text-red-500 mr-3 mt-0.5" size={20} />
                <div>
                  <p className="text-red-800 font-medium">Error</p>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                </div>
              </div>
            )}

            {success && (
              <div
                className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start"
                style={{
                  display: "flex",
                  width: "100%",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <CheckCircle className="text-green-500 mr-3 mt-0.5" size={20} />
                <div>
                  <p className="text-green-800 font-medium">Success</p>
                  <p className="text-green-700 text-sm mt-1">{success}</p>
                </div>
              </div>
            )}

            {/* Result Image */}
            {resultImage && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Result</h2>
                  <button
                    onClick={downloadImage}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Download className="mr-2" size={16} />
                    Download
                  </button>
                </div>

                <div className="border rounded-lg overflow-hidden bg-gray-50">
                  <img
                    src={resultImage}
                    alt="Composite result"
                    className="w-full h-auto max-h-96 object-contain"
                  />
                </div>

                <div className="mt-4 text-sm text-gray-600">
                  <p>
                    <strong>Mode:</strong>{" "}
                    {blendModes.find((m) => m.value === params.mode)?.label}
                  </p>
                  {params.mode === "overlay" || params.mode === "add" ? (
                    <p>
                      <strong>Alpha:</strong> {params.alpha}
                    </p>
                  ) : null}
                  {params.mode === "trails" ? (
                    <p>
                      <strong>Decay:</strong> {params.decay}
                    </p>
                  ) : null}
                  <p>
                    <strong>Frame Skip:</strong> {params.frame_skip}
                  </p>
                </div>
              </div>
            )}

            {/* Info Card */}
            {!resultImage && !isProcessing && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold mb-4">How it works</h3>
                <div className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-start">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 font-bold text-xs">1</span>
                    </div>
                    <p>
                      Upload a video file (max 10 seconds will be processed)
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 font-bold text-xs">2</span>
                    </div>
                    <p>
                      Choose a blend mode to determine how frames are combined
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 font-bold text-xs">3</span>
                    </div>
                    <p>
                      Adjust settings for fine-tuned control over the result
                    </p>
                  </div>
                  <div className="flex items-start">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 font-bold text-xs">4</span>
                    </div>
                    <p>Download your composite image</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCompositeApp;
