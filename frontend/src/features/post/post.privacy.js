import { Globe2, Lock, Users } from "lucide-react";

export const POST_VISIBILITY_OPTIONS = [
  {
    value: "public",
    label: "Public",
    description: "Anyone signed in can see this post.",
    icon: Globe2,
  },
  {
    value: "friends",
    label: "Friends",
    description: "Only you and your friends can see this post.",
    icon: Users,
  },
  {
    value: "onlyMe",
    label: "Only me",
    description: "Only you can see this post.",
    icon: Lock,
  },
];

export const DEFAULT_POST_VISIBILITY = "public";

export const getPostVisibilityOption = (value) =>
  POST_VISIBILITY_OPTIONS.find((option) => option.value === value) ??
  POST_VISIBILITY_OPTIONS[0];
