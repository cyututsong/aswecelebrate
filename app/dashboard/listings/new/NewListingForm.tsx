"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Props = {
  categories: Category[];
};

export default function NewListingForm({ categories }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [currency, setCurrency] = useState("PHP");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (categoryIds.length === 0) {
      setError("Please select at least one category.");
      return;
    }

    setLoading(true);

    const { data, error: submitError } = await supabase.rpc(
      "create_vendor_listing",
      {
        p_name: name,
        p_tagline: tagline,
        p_description: description,
        p_contact_email: email,
        p_contact_phone: phone,
        p_website_url: website,
        p_price_range: priceRange,
        p_currency_code: currency,
        p_category_ids: categoryIds,
      },
    );

    setLoading(false);

    if (submitError) {
      setError(submitError.message);
      return;
    }

    if (!data || data.length === 0) {
      setError("Listing could not be created. Please try again.");
      return;
    }

    router.push("/dashboard/listing");
    router.refresh();
  }

  const inputClass =
    "w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-[#111111] outline-none transition focus:border-[#d9541e]";

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="font-heading text-xl font-semibold">
          Business information
        </h2>

        <div className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Business name *
            </label>
            <input
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder="e.g. Juan's Wedding Photography"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Tagline</label>
            <input
              maxLength={160}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className={inputClass}
              placeholder="A short introduction to your business"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Description
            </label>
            <textarea
              rows={5}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
              placeholder="Tell couples about your services and experience"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="font-heading text-xl font-semibold">Categories *</h2>
        <p className="mt-1 text-sm text-gray-500">
          Select all categories that apply to your business.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                categoryIds.includes(category.id)
                  ? "border-[#d9541e] bg-[#d9541e]/5"
                  : "border-black/10 hover:border-black/30"
              }`}
            >
              <input
                type="checkbox"
                checked={categoryIds.includes(category.id)}
                onChange={() => toggleCategory(category.id)}
                className="accent-[#d9541e]"
              />
              <span className="text-sm font-medium">{category.name}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="font-heading text-xl font-semibold">Contact details</h2>

        <div className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Contact email
            </label>
            <input
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="hello@example.com"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Phone number
            </label>
            <input
              type="tel"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
              placeholder="+63..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Website</label>
            <input
              type="url"
              maxLength={2048}
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className={inputClass}
              placeholder="https://yourwebsite.com"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-6">
        <h2 className="font-heading text-xl font-semibold">Pricing</h2>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Price range
            </label>
            <input
              maxLength={100}
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className={inputClass}
              placeholder="e.g. ₱15,000 - ₱50,000"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputClass}
            >
              <option value="PHP">PHP - Philippine Peso</option>
              <option value="USD">USD - US Dollar</option>
              <option value="AUD">AUD - Australian Dollar</option>
              <option value="SGD">SGD - Singapore Dollar</option>
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">
          Your listing will be submitted for admin approval.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#d9541e] px-6 py-3 font-semibold text-white transition hover:bg-[#b94316] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Submitting..." : "Submit listing"}
        </button>
      </div>
    </form>
  );
}
