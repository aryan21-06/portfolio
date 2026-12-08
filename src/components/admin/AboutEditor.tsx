"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import ImageUploadField from "@/src/components/admin/ImageUploadField";
import type { About, SocialLink } from "@/src/lib/types";

const EMPTY_ABOUT: About = {
  displayName: "Aryan Sewani",
  handle: "aryan21-06",
  headline: "Full-stack developer building useful software.",
  shortBio: "",
  longBio: "",
  location: "",
  timezone: "Asia/Kolkata",
  availability: { status: "available", label: "Open to opportunities" },
  email: "",
  avatarUrl: "",
  socialLinks: [],
  interests: [],
  currentlyWorkingOn: "",
  resumeUrl: "",
};

export default function AboutEditor({ initialAbout }: { initialAbout: About | null }) {
  const router = useRouter();
  const base = initialAbout ?? EMPTY_ABOUT;

  const [displayName, setDisplayName] = useState(base.displayName);
  const [handle, setHandle] = useState(base.handle);
  const [headline, setHeadline] = useState(base.headline);
  const [shortBio, setShortBio] = useState(base.shortBio);
  const [longBio, setLongBio] = useState(base.longBio);
  const [location, setLocation] = useState(base.location);
  const [timezone, setTimezone] = useState(base.timezone);
  const [availStatus, setAvailStatus] = useState(base.availability?.status ?? "available");
  const [availLabel, setAvailLabel] = useState(base.availability?.label ?? "Open to opportunities");
  const [email, setEmail] = useState(base.email);
  const [avatarUrl, setAvatarUrl] = useState(base.avatarUrl ?? "");
  const [currentlyWorkingOn, setCurrentlyWorkingOn] = useState(base.currentlyWorkingOn ?? "");
  const [resumeUrl, setResumeUrl] = useState(base.resumeUrl ?? "");
  const [interestsText, setInterestsText] = useState((base.interests ?? []).join(", "));
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(base.socialLinks ?? []);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const payload = {
        displayName,
        handle,
        headline,
        shortBio,
        longBio,
        location,
        timezone,
        availability: { status: availStatus, label: availLabel },
        email,
        avatarUrl,
        currentlyWorkingOn,
        resumeUrl,
        interests: interestsText
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean),
        socialLinks: socialLinks.filter((s) => s.label.trim() && s.url.trim()),
      };

      const res = await fetch("/api/admin/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to update site profile");

      setMessage("Site profile updated and homepage /about /resume revalidated.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium text-[#f3f5ed]">Site &amp; About Profile</h1>
        <p className="text-xs text-[#979b8e] mt-1">
          Controls the MOTD homepage card, /about, and /resume contact/availability blocks.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-md bg-[#202d1d] border border-[#49693f] text-xs font-mono text-[#b9e6a8]">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md bg-[#2b1f1c] border border-[#6e3a2d] text-xs font-mono text-[#e38c71]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#20221f] border border-[#393c35] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Display Name</label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Handle</label>
            <input
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#d5f258] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-mono uppercase text-[#979b8e]">Headline</label>
          <input
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-mono uppercase text-[#979b8e]">Short Bio (Homepage &amp; About Intro)</label>
          <textarea
            required
            rows={2}
            value={shortBio}
            onChange={(e) => setShortBio(e.target.value)}
            className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-mono uppercase text-[#979b8e]">Long Bio</label>
          <textarea
            required
            rows={3}
            value={longBio}
            onChange={(e) => setLongBio(e.target.value)}
            className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Timezone</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Availability Status</label>
            <input
              value={availStatus}
              onChange={(e) => setAvailStatus(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">Availability Label</label>
            <input
              value={availLabel}
              onChange={(e) => setAvailLabel(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              Currently Working On
            </label>
            <input
              value={currentlyWorkingOn}
              onChange={(e) => setCurrentlyWorkingOn(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-mono uppercase text-[#979b8e]">
              External Resume PDF URL (optional)
            </label>
            <input
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-mono uppercase text-[#979b8e]">
            Interests (comma-separated)
          </label>
          <input
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
            className="w-full bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
          />
        </div>

        <ImageUploadField
          label="Avatar Image (optional)"
          value={avatarUrl}
          onChange={setAvatarUrl}
          folder="about"
        />

        {/* Social Links */}
        <div className="space-y-3 pt-2 border-t border-[#393c35]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-mono uppercase text-[#979b8e]">Social Links</label>
            <button
              type="button"
              onClick={() => setSocialLinks((prev) => [...prev, { label: "", url: "" }])}
              className="inline-flex items-center gap-1 text-xs font-mono text-[#d5f258] hover:underline"
            >
              <Plus size={13} /> Add link
            </button>
          </div>

          <div className="space-y-2">
            {socialLinks.map((link, index) => (
              <div key={index} className="flex flex-wrap gap-2">
                <input
                  value={link.label}
                  onChange={(e) =>
                    setSocialLinks((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, label: e.target.value } : item
                      )
                    )
                  }
                  placeholder="GitHub"
                  className="w-36 bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm text-[#eceee6] focus:border-[#d5f258] outline-none"
                />
                <input
                  value={link.url}
                  onChange={(e) =>
                    setSocialLinks((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, url: e.target.value } : item
                      )
                    )
                  }
                  placeholder="https://github.com/..."
                  className="flex-1 min-w-[200px] bg-[#171916] border border-[#393c35] rounded-md px-3 py-2 text-sm font-mono text-[#eceee6] focus:border-[#d5f258] outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSocialLinks((prev) => prev.filter((_, i) => i !== index))
                  }
                  className="p-2 rounded border border-[#393c35] text-[#979b8e] hover:text-[#e38c71]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-[#393c35]">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-xs font-mono font-medium bg-[#d5f258] text-[#171817] hover:opacity-90 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
