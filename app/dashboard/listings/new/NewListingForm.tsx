"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type PricingPackage = {
  name: string;
  price: string;
  currency_code: string;
  price_type: "fixed" | "starting_from";
  duration: string;
  description: string;
  inclusions: string[];
  is_popular: boolean;
};

type Props = {
  categories: Category[];
};

const createPackage = (): PricingPackage => ({
  name: "",
  price: "",
  currency_code: "PHP",
  price_type: "fixed",
  duration: "",
  description: "",
  inclusions: [""],
  is_popular: false,
});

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
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function updatePackage(
    index: number,
    field: keyof PricingPackage,
    value: string | boolean | string[],
  ) {
    setPackages((current) =>
      current.map((pkg, i) => (i === index ? { ...pkg, [field]: value } : pkg)),
    );
  }

  function addPackage() {
    if (packages.length >= 5) return;
    setPackages((current) => [...current, createPackage()]);
  }

  function removePackage(index: number) {
    setPackages((current) => current.filter((_, i) => i !== index));
  }

  function addInclusion(packageIndex: number) {
    setPackages((current) =>
      current.map((pkg, i) =>
        i === packageIndex
          ? { ...pkg, inclusions: [...pkg.inclusions, ""] }
          : pkg,
      ),
    );
  }

  function updateInclusion(
    packageIndex: number,
    inclusionIndex: number,
    value: string,
  ) {
    setPackages((current) =>
      current.map((pkg, i) =>
        i === packageIndex
          ? {
              ...pkg,
              inclusions: pkg.inclusions.map((item, j) =>
                j === inclusionIndex ? value : item,
              ),
            }
          : pkg,
      ),
    );
  }

  function removeInclusion(packageIndex: number, inclusionIndex: number) {
    setPackages((current) =>
      current.map((pkg, i) =>
        i === packageIndex
          ? {
              ...pkg,
              inclusions: pkg.inclusions.filter((_, j) => j !== inclusionIndex),
            }
          : pkg,
      ),
    );
  }

  function setPopularPackage(index: number) {
    setPackages((current) =>
      current.map((pkg, i) => ({
        ...pkg,
        is_popular: i === index,
      })),
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (categoryIds.length === 0) {
      setError("Please select at least one category.");
      return;
    }

    if (packages.length > 5) {
      setError("You can add a maximum of 5 packages.");
      return;
    }

    for (const [index, pkg] of packages.entries()) {
      if (pkg.name.trim().length < 2) {
        setError(`Package ${index + 1}: Name must be at least 2 characters.`);
        return;
      }

      if (
        pkg.price.trim() === "" ||
        !Number.isFinite(Number(pkg.price)) ||
        Number(pkg.price) < 0
      ) {
        setError(`Package ${index + 1}: Please enter a valid price.`);
        return;
      }

      if (pkg.inclusions.some((item) => item.trim() === "")) {
        setError(
          `Package ${index + 1}: Please complete or remove empty inclusions.`,
        );
        return;
      }
    }

    setLoading(true);

    const cleanedPackages = packages.map((pkg) => ({
      ...pkg,
      name: pkg.name.trim(),
      price: Number(pkg.price),
      duration: pkg.duration.trim(),
      description: pkg.description.trim(),
      inclusions: pkg.inclusions.map((item) => item.trim()),
    }));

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
        p_packages: cleanedPackages,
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
        <h2 className="font-heading text-xl font-semibold">General pricing</h2>
        <p className="mt-1 text-sm text-gray-500">
          Optional overall price range for your business.
        </p>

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

      {/* Dynamic Pricing Packages */}
      <section className="rounded-2xl border border-black/10 bg-white p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Pricing packages
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Add up to 5 packages. This section is optional.
            </p>
          </div>

          <span className="rounded-full bg-[#f3eee3] px-4 py-2 text-sm font-semibold">
            {packages.length} / 5 packages
          </span>
        </div>

        <div className="mt-6 space-y-6">
          {packages.map((pkg, index) => (
            <div key={index} className="rounded-2xl border border-black/10 p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Package {index + 1}</h3>

                <button
                  type="button"
                  onClick={() => removePackage(index)}
                  className="text-sm font-medium text-red-600 hover:text-red-800"
                >
                  Remove
                </button>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Package name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={pkg.name}
                    onChange={(e) =>
                      updatePackage(index, "name", e.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. Premium Wedding Package"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Price *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="9999999999.99"
                    step="0.01"
                    value={pkg.price}
                    onChange={(e) =>
                      updatePackage(index, "price", e.target.value)
                    }
                    className={inputClass}
                    placeholder="25000"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Currency
                  </label>
                  <select
                    value={pkg.currency_code}
                    onChange={(e) =>
                      updatePackage(index, "currency_code", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="PHP">PHP - Philippine Peso</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="AUD">AUD - Australian Dollar</option>
                    <option value="SGD">SGD - Singapore Dollar</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Pricing type
                  </label>
                  <select
                    value={pkg.price_type}
                    onChange={(e) =>
                      updatePackage(
                        index,
                        "price_type",
                        e.target.value as PricingPackage["price_type"],
                      )
                    }
                    className={inputClass}
                  >
                    <option value="fixed">Fixed price</option>
                    <option value="starting_from">Starting from</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Duration
                  </label>
                  <input
                    maxLength={100}
                    value={pkg.duration}
                    onChange={(e) =>
                      updatePackage(index, "duration", e.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. 8 hours coverage"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium">
                  Package description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={pkg.description}
                  onChange={(e) =>
                    updatePackage(index, "description", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Describe what makes this package special"
                />
              </div>

              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-medium">Inclusions</label>

                  <button
                    type="button"
                    onClick={() => addInclusion(index)}
                    className="text-sm font-semibold text-[#d9541e]"
                  >
                    + Add inclusion
                  </button>
                </div>

                <div className="space-y-3">
                  {pkg.inclusions.map((inclusion, inclusionIndex) => (
                    <div key={inclusionIndex} className="flex gap-2">
                      <input
                        required
                        maxLength={200}
                        value={inclusion}
                        onChange={(e) =>
                          updateInclusion(index, inclusionIndex, e.target.value)
                        }
                        className={inputClass}
                        placeholder="e.g. 2 professional photographers"
                      />

                      <button
                        type="button"
                        disabled={pkg.inclusions.length === 1}
                        onClick={() => removeInclusion(index, inclusionIndex)}
                        className="rounded-lg px-3 text-red-600 disabled:opacity-30"
                        aria-label="Remove inclusion"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-black/10 p-4">
                <input
                  type="checkbox"
                  checked={pkg.is_popular}
                  onChange={() => setPopularPackage(index)}
                  className="accent-[#d9541e]"
                />
                <span className="text-sm font-medium">
                  Mark as Most Popular
                </span>
              </label>
            </div>
          ))}
        </div>

        {packages.length < 5 && (
          <button
            type="button"
            onClick={addPackage}
            className="mt-5 w-full rounded-xl border border-dashed border-[#d9541e] px-5 py-4 font-semibold text-[#d9541e] transition hover:bg-[#d9541e]/5"
          >
            + Add pricing package
          </button>
        )}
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
