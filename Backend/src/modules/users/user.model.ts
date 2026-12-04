import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema(
  {
    privacy: {
      profileVisibility: {
        type: String,
        enum: ["public", "friends"],
        default: "public",
      },
      allowFriendRequests: {
        type: Boolean,
        default: true,
      },
      messagePrivacy: {
        type: String,
        enum: ["everyone", "friends"],
        default: "everyone",
      },
    },
    notifications: {
      likes: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    emailVerifiedAt: {
      type: Date,
      default: null,
    },
    pendingEmail: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    phoneNumber: {
      type: Number,
    },
    imageUrl: {
      type: String,
    },
    imagePublicId: {
      type: String,
    },
    address: {
      type: String,
    },
    bio: {
      type: String,
      default: "This is your bio",
      maxlength: 50,
      trim: true,
    },
    highlight: [
      {
        post: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Post",
          required: true,
        },
        meidaIndex: {
          type: Number,
          default: 0,
          required: true,
        },
        type: { type: String, enum: ["image", "video"], default: "image" },
        memo: {
          type: String,
          maxLength: 24,
          trim: true,
        },
      },
    ],
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

export default User;
