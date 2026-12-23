import mongoose from 'mongoose';

const PhotoSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    width: {
      type: Number,
      required: true,
    },
    height: {
      type: Number,
      required: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

PhotoSchema.index({ order: 1, createdAt: -1 });

const Photo = mongoose.models.Photo || mongoose.model('Photo', PhotoSchema);

export default Photo;
