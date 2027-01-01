import mongoose from 'mongoose';

const ProjectVideoSchema = new mongoose.Schema(
  {
    projectSlug: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    videoType: {
      type: String,
      enum: ['youtube', 'mp4'],
      default: 'youtube',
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

ProjectVideoSchema.index({ order: 1, createdAt: -1 });

const ProjectVideo =
  mongoose.models.ProjectVideo ||
  mongoose.model('ProjectVideo', ProjectVideoSchema);

export default ProjectVideo;
