import React from "react";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  getPostVisibilityOption,
  POST_VISIBILITY_OPTIONS,
} from "../post.privacy";

const PostPrivacySelect = ({ value, onChange, disabled = false }) => {
  const selected = getPostVisibilityOption(value);
  const SelectedIcon = selected.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={`Post privacy: ${selected.label}`}
          className="gap-1.5 text-xs"
        >
          <SelectedIcon size={14} className="text-gray-500" />
          {selected.label}
          <ChevronDown size={13} className="text-gray-400" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="z-[60] w-72 p-1.5">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-gray-500">
          Who can see this post?
        </DropdownMenuLabel>

        <DropdownMenuRadioGroup value={selected.value} onValueChange={onChange}>
          {POST_VISIBILITY_OPTIONS.map((option) => {
            const Icon = option.icon;

            return (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                className="items-start gap-2 py-2"
              >
                <Icon size={16} className="mt-0.5 shrink-0 text-gray-500" />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-gray-800">
                    {option.label}
                  </span>
                  <span className="text-[11px] leading-snug text-gray-500">
                    {option.description}
                  </span>
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default PostPrivacySelect;
