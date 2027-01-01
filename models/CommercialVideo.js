import mongoose from 'mongoose';

const CommercialVideoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    videoType: {
      type: String,
      enum: ['mp4', 'youtube'],
      default: 'mp4',
    },
    videoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    videoPublicId: {
      type: String,
      default: '',
      trim: true,
    },
    youtubeUrl: {
      type: String,
      default: '',
      trim: true,
    },
    ytId: {
      type: String,
      default: '',
      trim: true,
    },
    thumbnailUrl: {
      type: String,
      required: true,
      trim: true,
    },
    thumbnailPublicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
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

CommercialVideoSchema.index({ order: 1, createdAt: -1 });

const CommercialVideo =
  mongoose.models.CommercialVideo ||
  mongoose.model('CommercialVideo', CommercialVideoSchema);

export default CommercialVideo;
