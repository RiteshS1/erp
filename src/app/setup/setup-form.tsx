"use client";

import { useState, useTransition, type CSSProperties } from "react";
import { IndustryArt } from "@/components/art/industry-art";
import { RoleArt } from "@/components/art/role-art";
import { NAV } from "@/components/shell/nav-config";
import { ICONS } from "@/components/shell/sidebar-nav";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ColorField } from "@/components/ui/color-field";
import { Field, FormError, Input } from "@/components/ui/form";
import { INDUSTRIES, INDUSTRY_IDS, type Industry } from "@/lib/industries";
import { can, ROLE_LABEL, ROLES, type Role } from "@/lib/rbac";
import { ROLE_STORIES } from "@/lib/role-stories";
import { brandVariables, monogram } from "@/lib/theme";
import { createCompanyAction } from "@/modules/company/actions";

const option =
  "border-line hover:bg-canvas has-checked:bg-sunken flex cursor-pointer items-center gap-3 border-b px-4 py-2.5 last:border-b-0 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ink";

export function SetupForm({
  initialIndustry,
  initialRole,
}: {
  initialIndustry: Industry;
  initialRole: Role;
}) {
  const [industry, setIndustry] = useState(initialIndustry);
  const [name, setName] = useState("");
  /* The colour follows the industry until the user picks one. */
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [role, setRole] = useState(initialRole);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const color = pickedColor ?? INDUSTRIES[industry].brandColor;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      setError(null);
      const result = await createCompanyAction({ name, industry, brandColor: color, role });
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <form onSubmit={submit} className="flex flex-col gap-8">
        <fieldset>
          <legend className="mb-1.5 font-medium">Industry</legend>
          <div className="border-line-strong bg-surface overflow-hidden rounded-lg border">
            {INDUSTRY_IDS.map((id) => (
              <label key={id} className={option}>
                <input
                  type="radio"
                  name="industry"
                  value={id}
                  checked={industry === id}
                  onChange={() => setIndustry(id)}
                  className="accent-ink size-4 shrink-0 outline-none"
                />
                <IndustryArt industry={id} className="order-last h-10 shrink-0" />
                <span className="flex-1 leading-5">
                  <span className="block font-medium">{INDUSTRIES[id].label}</span>
                  <span className="text-muted block">{INDUSTRIES[id].summary}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Company name" htmlFor="company-name">
          <Input
            id="company-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={INDUSTRIES[industry].sampleName}
            required
            minLength={2}
            maxLength={40}
            autoComplete="organization"
          />
        </Field>

        <ColorField value={color} onChange={setPickedColor} />

        <fieldset>
          <legend className="mb-1.5 font-medium">Your role</legend>
          <div className="border-line-strong bg-surface overflow-hidden rounded-lg border">
            {ROLES.map((r) => (
              <label key={r} className={option}>
                <input
                  type="radio"
                  name="role"
                  value={r}
                  checked={role === r}
                  onChange={() => setRole(r)}
                  className="accent-ink size-4 shrink-0 outline-none"
                />
                <RoleArt role={r} className="order-last h-10 shrink-0" />
                <span className="flex-1 leading-5">
                  <span className="block font-medium">{ROLE_LABEL[r]}</span>
                  <span className="text-muted block">{ROLE_STORIES[r].summary}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="text-muted mt-1.5 text-[13px] leading-5">
            You can switch to any other role later, from the menu with your name.
          </p>
        </fieldset>

        <FormError message={error} />
        <div>
          <Button type="submit" disabled={pending} className="h-11 w-full px-5 text-base sm:w-auto">
            {pending
              ? "Adding products, stock and orders"
              : `Create and open as ${ROLE_LABEL[role].toLowerCase()}`}
          </Button>
        </div>
      </form>

      <div className="lg:sticky lg:top-8">
        <p className="mb-1.5 font-medium">Preview</p>
        <Preview
          name={name.trim() || INDUSTRIES[industry].sampleName}
          color={color}
          industry={industry}
          role={role}
        />
      </div>
    </div>
  );
}

/** Miniature of the application as the chosen role will see it. */
function Preview({
  name,
  color,
  industry,
  role,
}: {
  name: string;
  color: string;
  industry: Industry;
  role: Role;
}) {
  const profile = INDUSTRIES[industry];
  const story = ROLE_STORIES[role];
  const screens = NAV.flatMap((g) => g.items).filter((i) => can(role, i.permission));
  return (
    <div
      style={brandVariables(color) as CSSProperties}
      className="border-line-strong bg-canvas grid overflow-hidden rounded-lg border sm:grid-cols-[13rem_minmax(0,1fr)]"
      data-testid="preview"
    >
      <div className="bg-surface border-line border-b p-3 sm:border-r sm:border-b-0">
        <p className="flex items-center gap-2 pb-3">
          <span
            className="grid size-7 shrink-0 place-items-center rounded-md text-xs font-semibold"
            style={{ background: "var(--brand)", color: "var(--brand-ink)" }}
          >
            {monogram(name)}
          </span>
          <span className="truncate font-semibold">{name}</span>
        </p>
        <ul className="hidden text-[13px] sm:block">
          {screens.map((s, i) => {
            const Icon = ICONS[s.icon];
            return (
              <li
                key={s.href}
                className={cn("flex h-7 items-center gap-2 rounded px-2", i > 0 && "text-muted")}
                style={i === 0 ? { background: "var(--brand)", color: "var(--brand-ink)" } : undefined}
              >
                <Icon size={14} strokeWidth={1.75} className="shrink-0" />
                <span className="truncate">
                  {s.href === "/master/products" ? profile.terms.products : s.label}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="min-w-0 p-4">
        <RoleArt role={role} className="float-right ml-3 h-16" />
        <p className="text-lg font-semibold font-stretch-semi-expanded">{ROLE_LABEL[role]}</p>
        <p className="text-muted mt-1 leading-5">{story.story}</p>
        <ul className="border-line bg-surface mt-4 rounded-md border">
          {story.tasks.map((t) => (
            <li key={t.label} className="border-line border-b px-3 py-2 last:border-b-0">
              {t.label}
            </li>
          ))}
        </ul>
        <p className="mt-5 font-medium">{profile.terms.products} to start with</p>
        <ul className="text-muted mt-1 leading-6">
          {profile.sampleProducts.map((p) => (
            <li key={p} className="truncate">
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
