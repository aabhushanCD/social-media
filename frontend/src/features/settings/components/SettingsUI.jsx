import React from "react";

import { Switch } from "@/components/ui/switch";

export const SettingsHeader = ({ title, description }) => (
  <div className="mb-6">
    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
      {title}
    </h1>
    {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
  </div>
);

export const SettingsCard = ({ title, description, children, footer }) => (
  <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    {(title || description) && (
      <div className="border-b border-gray-100 px-5 py-4">
        {title && (
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        )}
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            {description}
          </p>
        )}
      </div>
    )}

    <div className="px-5 py-4">{children}</div>
    {footer && (
      <div className="flex justify-end border-t border-gray-100 bg-gray-50/60 px-5 py-3">
        {footer}
      </div>
    )}
  </section>
);

export const SettingsToggleRow = ({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-900">{title}</p>
      {description && (
        <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
          {description}
        </p>
      )}
    </div>
    <Switch
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={title}
    />
  </div>
);
