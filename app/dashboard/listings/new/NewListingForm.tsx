"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Package = {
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

const steps = [
  "Categories",
  "Business",
  "Description",
  "Contact",
  "Pricing",
  "Packages",
  "Review",
];

const emptyPackage = (): Package => ({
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

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [currency, setCurrency] = useState("PHP");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-2xl border border-black/10 bg-white px-5 py-4 text-[#111] outline-none transition focus:border-[#d9541e] focus:ring-2 focus:ring-[#d9541e]/10";

  const selectedCategories = categories.filter((category) =>
    categoryIds.includes(category.id),
  );

  function toggleCategory(id: string) {
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function updatePackage(index: number, field: keyof Package, value: unknown) {
    setPackages((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function addPackage() {
    if (packages.length >= 5) return;
    setPackages((current) => [...current, emptyPackage()]);
  }

  function removePackage(index: number) {
    setPackages((current) => current.filter((_, i) => i !== index));
  }

  function setPopular(index: number, checked: boolean) {
    setPackages((current) =>
      current.map((item, i) => ({
        ...item,
        is_popular: i === index ? checked : false,
      })),
    );
  }

  function updateInclusion(
    packageIndex: number,
    inclusionIndex: number,
    value: string,
  ) {
    setPackages((current) =>
      current.map((item, i) =>
        i === packageIndex
          ? {
              ...item,
              inclusions: item.inclusions.map((inclusion, j) =>
                j === inclusionIndex ? value : inclusion,
              ),
            }
          : item,
      ),
    );
  }

  function addInclusion(packageIndex: number) {
    setPackages((current) =>
      current.map((item, i) =>
        i === packageIndex
          ? { ...item, inclusions: [...item.inclusions, ""] }
          : item,
      ),
    );
  }

  function removeInclusion(packageIndex: number, inclusionIndex: number) {
    setPackages((current) =>
      current.map((item, i) =>
        i === packageIndex
          ? {
              ...item,
              inclusions: item.inclusions.filter(
                (_, j) => j !== inclusionIndex,
              ),
            }
          : item,
      ),
    );
  }

  function validateStep(): boolean {
    setError("");

    if (step === 0 && categoryIds.length === 0) {
      setError("Please select at least one category.");
      return false;
    }

    if (step === 1 && name.trim().length < 2) {
      setError("Business name must be at least 2 characters.");
      return false;
    }

    if (step === 3 && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }

    if (step === 4 && currency.length !== 3) {
      setError("Please select a valid currency.");
      return false;
    }

    if (step === 5) {
      for (const item of packages) {
        if (item.name.trim().length < 2) {
          setError("Each package needs a name of at least 2 characters.");
          return false;
        }

        const price = Number(item.price);

        if (!item.price.trim() || !Number.isFinite(price) || price < 0) {
          setError("Enter a valid non-negative price for every package.");
          return false;
        }

        if (!["fixed", "starting_from"].includes(item.price_type)) {
          setError("Please choose a valid package price type.");
          return false;
        }

        if (
          item.inclusions.some((inclusion) => inclusion.trim().length === 0)
        ) {
          setError("Please complete or remove empty package inclusions.");
          return false;
        }
      }
    }

    return true;
  }

  function nextStep() {
    if (!validateStep()) return;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  function previousStep() {
    setError("");
    setStep((current) => Math.max(current - 1, 0));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (step !== steps.length - 1) {
      nextStep();
      return;
    }

    if (categoryIds.length === 0 || name.trim().length < 2) {
      setError("Please review your business name and categories.");
      return;
    }

    if (packages.length > 5) {
      setError("You can add a maximum of 5 packages.");
      return;
    }

    for (const item of packages) {
      if (
        item.name.trim().length < 2 ||
        !item.price.trim() ||
        !Number.isFinite(Number(item.price)) ||
        Number(item.price) < 0 ||
        item.inclusions.some((inclusion) => !inclusion.trim())
      ) {
        setError("Please check your pricing packages before submitting.");
        return;
      }
    }

    setLoading(true);
    setError("");

    const cleanedPackages = packages.map((item) => ({
      name: item.name.trim(),
      price: Number(item.price),
      currency_code: item.currency_code,
      price_type: item.price_type,
      duration: item.duration.trim(),
      description: item.description.trim(),
      inclusions: item.inclusions
        .map((inclusion) => inclusion.trim())
        .filter(Boolean),
      is_popular: item.is_popular,
    }));

    const { data, error: submitError } = await supabase.rpc(
      "create_vendor_listing",
      {
        p_name: name.trim(),
        p_tagline: tagline.trim(),
        p_description: description.trim(),
        p_contact_email: email.trim(),
        p_contact_phone: phone.trim(),
        p_website_url: website.trim(),
        p_price_range: priceRange.trim(),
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

  const headingClass = "text-3xl font-semibold tracking-tight sm:text-4xl";
  const descriptionClass = "mt-3 text-base text-black/55 sm:text-lg";

  return (
    <div className="min-h-screen bg-[#f3eee3] text-[#111111]">
      <style jsx global>{`
        @keyframes listingSlide {
          from {
            opacity: 0;
            transform: translateX(18px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .listing-slide {
          animation: listingSlide 260ms ease-out;
        }
      `}</style>

      {/* Header */}
      <header className="flex h-20 items-center justify-between border-b border-black/10 px-6 sm:px-10">
        <a
          href="/dashboard"
          className="text-lg font-bold tracking-tight sm:text-xl"
        >
          AsWeCelebrate<span className="text-[#d9541e]">.</span>
        </a>

        <button
          type="button"
          onClick={() => router.push("/dashboard/listing")}
          className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium transition hover:bg-black/5"
        >
          Exit
        </button>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex min-h-[calc(100vh-5rem)] flex-col"
      >
        {/* Main content */}
        <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-12 sm:px-10 sm:py-16">
          <div key={step} className="listing-slide w-full">
            {/* Step 1 */}
            {step === 0 && (
              <>
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 1 · Categories
                </p>
                <h1 className={headingClass}>
                  What kind of services do you offer?
                </h1>
                <p className={descriptionClass}>
                  Choose every category that best describes your business.
                </p>

                <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((category) => {
                    const selected = categoryIds.includes(category.id);

                    return (
                      <button
                        type="button"
                        key={category.id}
                        onClick={() => toggleCategory(category.id)}
                        className={`min-h-28 rounded-2xl border p-6 text-left transition ${
                          selected
                            ? "border-[#d9541e] bg-[#d9541e]/5 ring-1 ring-[#d9541e]"
                            : "border-black/10 bg-white hover:border-black/30"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-3 font-semibold">
                          {category.name}
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                              selected
                                ? "border-[#d9541e] bg-[#d9541e] text-white"
                                : "border-black/20"
                            }`}
                          >
                            {selected ? "✓" : ""}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Step 2 */}
            {step === 1 && (
              <div className="mx-auto max-w-2xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 2 · Business
                </p>
                <h1 className={headingClass}>
                  What is the name of your business?
                </h1>
                <p className={descriptionClass}>
                  Make it easy for couples to recognize and remember you.
                </p>

                <div className="mt-10 space-y-6">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Business name *
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Juan's Wedding Photography"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Tagline
                    </label>
                    <input
                      maxLength={160}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className={inputClass}
                      placeholder="A short introduction to your business"
                    />
                    <p className="mt-2 text-xs text-black/45">
                      Optional · Keep it short and memorable.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3 */}
            {step === 2 && (
              <div className="mx-auto max-w-2xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 3 · Description
                </p>
                <h1 className={headingClass}>
                  Tell couples a little more about your business.
                </h1>
                <p className={descriptionClass}>
                  Share what makes your service special and what couples can
                  expect.
                </p>

                <div className="mt-10">
                  <label className="mb-2 block text-sm font-semibold">
                    Business description
                  </label>
                  <textarea
                    rows={9}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={inputClass}
                    placeholder="Tell couples about your services, experience, style, and what makes you different..."
                  />
                  <p className="mt-2 text-right text-xs text-black/45">
                    {description.length}/5000
                  </p>
                </div>
              </div>
            )}

            {/* Step 4 */}
            {step === 3 && (
              <div className="mx-auto max-w-2xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 4 · Contact
                </p>
                <h1 className={headingClass}>How can couples get in touch?</h1>
                <p className={descriptionClass}>
                  Add your business contact information.
                </p>

                <div className="mt-10 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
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
                    <label className="mb-2 block text-sm font-semibold">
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
                    <label className="mb-2 block text-sm font-semibold">
                      Website
                    </label>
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
              </div>
            )}

            {/* Step 5 */}
            {step === 4 && (
              <div className="mx-auto max-w-2xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 5 · Pricing
                </p>
                <h1 className={headingClass}>
                  Give couples an idea of your pricing.
                </h1>
                <p className={descriptionClass}>
                  You can also add detailed packages in the next step.
                </p>

                <div className="mt-10 space-y-6">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      General price range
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
                    <label className="mb-2 block text-sm font-semibold">
                      Currency
                    </label>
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
              </div>
            )}

            {/* Step 6 */}
            {step === 5 && (
              <div>
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 6 · Packages
                </p>
                <h1 className={headingClass}>Create pricing packages.</h1>
                <p className={descriptionClass}>
                  Optional · Add up to 5 packages to help couples compare your
                  services.
                </p>

                <div className="mt-8 space-y-6">
                  {packages.map((item, index) => (
                    <section
                      key={index}
                      className="rounded-3xl border border-black/10 bg-white p-6 sm:p-8"
                    >
                      <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-lg font-semibold">
                          Package {index + 1}
                        </h2>
                        <button
                          type="button"
                          onClick={() => removePackage(index)}
                          className="text-sm font-medium text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Package name *
                          </label>
                          <input
                            value={item.name}
                            onChange={(e) =>
                              updatePackage(index, "name", e.target.value)
                            }
                            className={inputClass}
                            placeholder="e.g. Premium Package"
                            maxLength={120}
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Price *
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price}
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
                            value={item.currency_code}
                            onChange={(e) =>
                              updatePackage(
                                index,
                                "currency_code",
                                e.target.value,
                              )
                            }
                            className={inputClass}
                          >
                            <option value="PHP">PHP</option>
                            <option value="USD">USD</option>
                            <option value="AUD">AUD</option>
                            <option value="SGD">SGD</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-medium">
                            Price type
                          </label>
                          <select
                            value={item.price_type}
                            onChange={(e) =>
                              updatePackage(index, "price_type", e.target.value)
                            }
                            className={inputClass}
                          >
                            <option value="fixed">Fixed price</option>
                            <option value="starting_from">Starting from</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-sm font-medium">
                            Duration
                          </label>
                          <input
                            value={item.duration}
                            onChange={(e) =>
                              updatePackage(index, "duration", e.target.value)
                            }
                            className={inputClass}
                            placeholder="e.g. 8 hours"
                            maxLength={120}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-2 block text-sm font-medium">
                            Package description
                          </label>
                          <textarea
                            rows={3}
                            value={item.description}
                            onChange={(e) =>
                              updatePackage(
                                index,
                                "description",
                                e.target.value,
                              )
                            }
                            className={inputClass}
                            placeholder="Describe what this package offers..."
                            maxLength={3000}
                          />
                        </div>
                      </div>

                      <div className="mt-7">
                        <label className="mb-3 block text-sm font-semibold">
                          Inclusions
                        </label>

                        <div className="space-y-3">
                          {item.inclusions.map((inclusion, inclusionIndex) => (
                            <div key={inclusionIndex} className="flex gap-2">
                              <input
                                value={inclusion}
                                onChange={(e) =>
                                  updateInclusion(
                                    index,
                                    inclusionIndex,
                                    e.target.value,
                                  )
                                }
                                className={inputClass}
                                placeholder="e.g. 1 photographer"
                                maxLength={250}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  removeInclusion(index, inclusionIndex)
                                }
                                className="rounded-xl px-3 text-sm text-red-600 hover:bg-red-50"
                                aria-label="Remove inclusion"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => addInclusion(index)}
                          className="mt-3 text-sm font-semibold text-[#d9541e] hover:underline"
                        >
                          + Add inclusion
                        </button>
                      </div>

                      <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-xl bg-[#f3eee3]/70 p-4">
                        <input
                          type="checkbox"
                          checked={item.is_popular}
                          onChange={(e) => setPopular(index, e.target.checked)}
                          className="accent-[#d9541e]"
                        />
                        <span className="text-sm font-medium">
                          Mark as popular package
                        </span>
                      </label>
                    </section>
                  ))}

                  {packages.length < 5 && (
                    <button
                      type="button"
                      onClick={addPackage}
                      className="w-full rounded-2xl border-2 border-dashed border-black/20 bg-white/50 px-6 py-8 text-center transition hover:border-[#d9541e] hover:bg-white"
                    >
                      <span className="block text-2xl text-[#d9541e]">+</span>
                      <span className="mt-2 block font-semibold">
                        Add a pricing package
                      </span>
                      <span className="mt-1 block text-sm text-black/50">
                        {packages.length} of 5 packages added
                      </span>
                    </button>
                  )}

                  {packages.length === 0 && (
                    <p className="text-sm text-black/50">
                      No packages added. You can continue and create them later.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Step 7 */}
            {step === 6 && (
              <div className="mx-auto max-w-3xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-[#d9541e]">
                  Step 7 · Review
                </p>
                <h1 className={headingClass}>Everything looking good?</h1>
                <p className={descriptionClass}>
                  Review your details before submitting your listing for
                  approval.
                </p>

                <div className="mt-10 space-y-5">
                  <ReviewCard title="Categories">
                    {selectedCategories.map((category) => (
                      <span
                        key={category.id}
                        className="mr-2 inline-block rounded-full bg-[#f3eee3] px-3 py-1.5 text-sm"
                      >
                        {category.name}
                      </span>
                    ))}
                  </ReviewCard>

                  <ReviewCard title="Business">
                    <p className="text-lg font-semibold">{name}</p>
                    {tagline && <p className="mt-1">{tagline}</p>}
                    {description && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-black/60">
                        {description}
                      </p>
                    )}
                  </ReviewCard>

                  <ReviewCard title="Contact">
                    <p>{email || "No email provided"}</p>
                    <p>{phone || "No phone provided"}</p>
                    <p>{website || "No website provided"}</p>
                  </ReviewCard>

                  <ReviewCard title="Pricing">
                    <p>{priceRange || "No general price range provided"}</p>
                    <p className="text-sm text-black/50">
                      Currency: {currency}
                    </p>
                    <div className="mt-3 space-y-2">
                      {packages.map((item, index) => (
                        <div
                          key={index}
                          className="rounded-xl bg-[#f3eee3] p-4"
                        >
                          <p className="font-semibold">{item.name}</p>
                          <p className="mt-1 text-sm">
                            {item.currency_code}{" "}
                            {Number(item.price).toLocaleString()}
                            {item.price_type === "starting_from"
                              ? " · Starting from"
                              : " · Fixed price"}
                          </p>
                        </div>
                      ))}
                      {packages.length === 0 && (
                        <p className="text-sm text-black/50">
                          No packages added.
                        </p>
                      )}
                    </div>
                  </ReviewCard>

                  <div className="rounded-2xl border border-[#d9541e]/20 bg-[#d9541e]/5 p-5 text-sm leading-6">
                    Your listing will be submitted as <strong>Pending</strong>.
                    It will need admin approval before becoming publicly
                    visible.
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}
          </div>
        </main>

        {/* Fixed wizard footer */}
        <footer className="sticky bottom-0 border-t border-black/10 bg-[#f3eee3]/95 backdrop-blur">
          <div className="h-1.5 bg-black/5">
            <div
              className="h-full bg-[#d9541e] transition-all duration-300"
              style={{
                width: `${((step + 1) / steps.length) * 100}%`,
              }}
            />
          </div>

          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-10">
            <div>
              <p className="text-sm font-semibold">
                {step + 1} of {steps.length}
              </p>
              <p className="text-xs text-black/50">{steps[step]}</p>
            </div>

            <div className="flex items-center gap-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={previousStep}
                  disabled={loading}
                  className="rounded-full px-5 py-3 text-sm font-semibold transition hover:bg-black/5 disabled:opacity-50"
                >
                  Back
                </button>
              )}

              {step < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="rounded-full bg-[#111111] px-7 py-3 text-sm font-semibold text-white transition hover:bg-black/80"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-full bg-[#d9541e] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#b94316] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Submitting..." : "Submit listing"}
                </button>
              )}
            </div>
          </div>
        </footer>
      </form>
    </div>
  );
}

function ReviewCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-6">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/45">
        {title}
      </h2>
      <div className="text-sm leading-6">{children}</div>
    </section>
  );
}
