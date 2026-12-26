"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ColorField } from "@/components/ui/color-field";
import { Field, FormError, FormSuccess, Input } from "@/components/ui/form";
import { updateCompanyAction } from "@/modules/company/actions";

export function SettingsForm(initial: { name: string; brandColor: string; approvalLimit: number }) {
  const [name, setName] = useState(initial.name);
  const [brandColor, setBrandColor] = useState(initial.brandColor);
  const [limit, setLimit] = useState(String(initial.approvalLimit));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await updateCompanyAction({ name, brandColor, approvalLimit: Number(limit) });
      setMessage(result.ok ? { ok: true, text: "Settings saved." } : { ok: false, text: result.error });
    });
  }

  return (
    <Card>
      <CardHeader title="Branding and limits" />
      <form onSubmit={submit} className="flex flex-col gap-6 p-4">
        {message &&
          (message.ok ? <FormSuccess message={message.text} /> : <FormError message={message.text} />)}
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Company name" htmlFor="name">
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={40}
            />
          </Field>
          <Field
            label="Approval limit in rupees"
            htmlFor="limit"
            help="approval"
            hint="Applies to purchase orders submitted from now on."
          >
            <Input
              id="limit"
              type="number"
              min={0}
              step={1}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
            />
          </Field>
        </div>
        <ColorField value={brandColor} onChange={setBrandColor} />
        <div className="flex justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving" : "Save settings"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
