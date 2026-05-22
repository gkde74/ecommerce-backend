const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: [true, "Please provide a filename"],
      trim: true,
    },
    url: {
      type: String,
      required: [true, "Please provide a file URL"],
      trim: true,
    },
    mimeType: {
      type: String,
      default: "application/octet-stream",
    },
    size: {
      type: Number,
      default: 0,
      min: 0,
    },
    publicId: String,
    fileType: {
      type: String,
      enum: ["image", "video", "document", "other"],
      default: "image",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

fileSchema.index({ filename: 1 });
fileSchema.index({ fileType: 1 });

module.exports = mongoose.model("File", fileSchema);
