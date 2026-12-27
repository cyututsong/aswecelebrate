"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Style from "./NewListingForm.module.css";

import { FaHotel } from "react-icons/fa";
import { IoIosMic } from "react-icons/io";
import { MdFace4, MdCake } from "react-icons/md";
import { ImCamera } from "react-icons/im";
import { AiOutlineUsergroupAdd } from "react-icons/ai";
import { IoFastFoodOutline } from "react-icons/io5";

type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
};

type AttributeOption = {
  id: string;
  attribute_id: string;
  label: string;
  value: string;
  sort_order: number;
};

type CategoryAttribute = {
  id: string;
  group_id: string;
  name: string;
  slug: string;
  input_type: string;
  is_required: boolean;
  is_filterable: boolean;
  sort_order: number;
  help_text?: string | null;
  options: AttributeOption[];
  group_name: string;
};

type ListingPackage = {
  name: string;
  price: string;
  currency_code: string;
  price_type: "fixed" | "starting_from";
  duration: string;
  description: string;
  inclusions: string[];
  is_popular: boolean;
};

type LocationData = {
  address_line: string;
  region: string;
  city: string;
  postal_code: string;
  country_code: string;
  latitude: string;
  longitude: string;
  service_area_only: boolean;
};

type UploadedImage = {
  id: string;
  name: string;
  type: string;
  size: number;
  preview: string;
};

type Props = {
  categories: Category[];
};

const MIN_IMAGES = 5;
const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const stepTitles = [
  "Category",
  "Business",
  "Location",
  "Upload Images",
  "Amenities",
  "Contact",
  "Pricing",
  "Review",
];

const emptyPackage = (): ListingPackage => ({
  name: "",
  price: "",
  currency_code: "PHP",
  price_type: "fixed",
  duration: "",
  description: "",
  inclusions: [""],
  is_popular: false,
});

const emptyLocation: LocationData = {
  address_line: "",
  region: "",
  city: "",
  postal_code: "",
  country_code: "PH",
  latitude: "",
  longitude: "",
  service_area_only: false,
};

export default function NewListingForm({ categories }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");

  const [location, setLocation] = useState<LocationData>(emptyLocation);

  const [attributes, setAttributes] = useState<CategoryAttribute[]>([]);
  const [attributeValues, setAttributeValues] = useState<
    Record<string, unknown>
  >({});

  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");

  const [social, setSocial] = useState({
    facebook: "",
    instagram: "",
    tiktok: "",
    x: "",
  });

  const [priceRange, setPriceRange] = useState("");
  const [currency, setCurrency] = useState("PHP");
  const [packages, setPackages] = useState<ListingPackage[]>([]);

  const [loadingAttributes, setLoadingAttributes] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Keep the vendor ID after RPC succeeds.
  // This prevents duplicate listings when image finalization needs retrying.
  const [createdVendorId, setCreatedVendorId] = useState<string | null>(null);

  const addressInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const mapQuery = [
    location.address_line,
    location.city,
    location.region,
    location.country_code,
  ]
    .filter(Boolean)
    .join(", ");

  // Revoke image preview URLs when the component unmounts.
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  // Load category-specific attributes.
  const loadCategoryAttributes = useCallback(
    async (categoryId: string) => {
      if (!categoryId) {
        setAttributes([]);
        setAttributeValues({});
        return;
      }

      setLoadingAttributes(true);
      setError("");

      try {
        const { data: groups, error: groupError } = await supabase
          .from("category_attribute_groups")
          .select("id,name,sort_order")
          .eq("category_id", categoryId)
          .order("sort_order");

        if (groupError) throw groupError;

        const groupIds = (groups ?? []).map((g: any) => g.id);

        if (!groupIds.length) {
          setAttributes([]);
          setAttributeValues({});
          return;
        }

        const { data: rawAttrs, error: attrError } = await supabase
          .from("category_attributes")
          .select(
            "id,group_id,name,slug,input_type,is_required,is_filterable,sort_order,help_text",
          )
          .in("group_id", groupIds)
          .order("sort_order");

        if (attrError) throw attrError;

        const attrIds = (rawAttrs ?? []).map((a: any) => a.id);

        let opts: AttributeOption[] = [];

        if (attrIds.length) {
          const { data: optionRows, error: optionError } = await supabase
            .from("category_attribute_options")
            .select("id,attribute_id,label,value,sort_order")
            .in("attribute_id", attrIds)
            .order("sort_order");

          if (optionError) throw optionError;

          opts = (optionRows ?? []) as AttributeOption[];
        }

        const groupName = new Map(
          (groups ?? []).map((g: any) => [g.id, g.name]),
        );

        const mapped = (rawAttrs ?? []).map((a: any) => ({
          ...a,
          group_name: String(groupName.get(a.group_id) ?? "Details"),
          options: opts.filter((o) => o.attribute_id === a.id),
        })) as CategoryAttribute[];

        setAttributes(mapped);

        setAttributeValues(
          Object.fromEntries(
            mapped.map((a) => [a.id, a.input_type === "multiselect" ? [] : ""]),
          ),
        );
      } catch (e: any) {
        setError(e?.message || "Unable to load category-specific amenities.");
        setAttributes([]);
      } finally {
        setLoadingAttributes(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    if (selectedCategoryId) {
      void loadCategoryAttributes(selectedCategoryId);
    }
  }, [selectedCategoryId, loadCategoryAttributes]);

  // Google Places Autocomplete.
  useEffect(() => {
    if (step !== 2) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey || !addressInputRef.current) return;

    const w = window as any;
    let autocomplete: any;
    let placeListener: any;
    let script: HTMLScriptElement | null = null;
    let cancelled = false;

    const attachAutocomplete = () => {
      if (cancelled || !w.google?.maps?.places || !addressInputRef.current) {
        return;
      }

      autocomplete = new w.google.maps.places.Autocomplete(
        addressInputRef.current,
        {
          fields: ["address_components", "formatted_address", "geometry"],
          types: ["geocode"],
        },
      );

      placeListener = autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        const components = place.address_components || [];

        const component = (type: string, short = false) => {
          const found = components.find((c: any) => c.types.includes(type));

          return found ? (short ? found.short_name : found.long_name) : "";
        };

        const city =
          component("locality") || component("administrative_area_level_2");

        const region = component("administrative_area_level_1");

        setLocation((old) => ({
          ...old,
          address_line: place.formatted_address || old.address_line,
          city: city || old.city,
          region: region || old.region,
          postal_code: component("postal_code") || old.postal_code,
          country_code: component("country", true) || old.country_code,
          latitude: place.geometry?.location?.lat()?.toString() || old.latitude,
          longitude:
            place.geometry?.location?.lng()?.toString() || old.longitude,
        }));
      });
    };

    if (w.google?.maps?.places) {
      attachAutocomplete();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        "script[data-google-places]",
      );

      if (existing) {
        existing.addEventListener("load", attachAutocomplete, {
          once: true,
        });
      } else {
        script = document.createElement("script");
        script.dataset.googlePlaces = "true";
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.onload = attachAutocomplete;
        script.onerror = () =>
          setNotice(
            "Google Places could not load. You can enter the address manually.",
          );

        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      placeListener?.remove();
    };
  }, [step]);

  const updateLocation = (key: keyof LocationData, value: string | boolean) => {
    setLocation((old) => ({ ...old, [key]: value }));
  };

  const updateAttribute = (id: string, value: unknown) => {
    setAttributeValues((old) => ({ ...old, [id]: value }));
  };

  // Upload selected images to temporary Hostinger storage.
  const handleImageSelection = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);

    // Allow selecting the same file again later.
    event.target.value = "";

    if (!files.length) return;

    setError("");
    setNotice("");

    if (uploadedImages.length + files.length > MAX_IMAGES) {
      setError(`You can upload a maximum of ${MAX_IMAGES} images.`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError("Only JPG, PNG and WebP images are supported.");
        return;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setError(`${file.name} exceeds the 5MB image size limit.`);
        return;
      }
    }

    setUploadingImages(true);

    try {
      const formData = new FormData();

      files.forEach((file) => {
        formData.append("files", file);
      });

      const response = await fetch("/api/listing-images", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to upload images.");
      }

      if (!Array.isArray(result.uploaded)) {
        throw new Error("The upload server returned an invalid response.");
      }

      if (result.uploaded.length !== files.length) {
        throw new Error(
          "Not all selected images were uploaded. Please try again.",
        );
      }

      const newImages: UploadedImage[] = result.uploaded.map(
        (uploaded: any, index: number) => {
          const originalFile = files[index];
          const preview = URL.createObjectURL(originalFile);

          previewUrlsRef.current.push(preview);

          return {
            id: uploaded.id,
            name: uploaded.name || originalFile.name,
            type: uploaded.type || originalFile.type,
            size: uploaded.size || originalFile.size,
            preview,
          };
        },
      );

      setUploadedImages((old) => [...old, ...newImages]);

      setNotice(`${newImages.length} image(s) uploaded successfully.`);
    } catch (e: any) {
      setError(e?.message || "Unable to upload images.");
    } finally {
      setUploadingImages(false);
    }
  };

  // Remove a staged image from Hostinger temporary storage.
  const removeUploadedImage = async (image: UploadedImage) => {
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/listing-images", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filenames: [image.id],
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to remove this image.");
      }

      URL.revokeObjectURL(image.preview);

      previewUrlsRef.current = previewUrlsRef.current.filter(
        (url) => url !== image.preview,
      );

      setUploadedImages((old) => old.filter((item) => item.id !== image.id));
    } catch (e: any) {
      setError(e?.message || "Unable to remove this image.");
    }
  };

  const addPackage = () => {
    if (packages.length >= 5) return;
    setPackages((old) => [...old, emptyPackage()]);
  };

  const updatePackage = (
    index: number,
    key: keyof ListingPackage,
    value: any,
  ) => {
    setPackages((old) =>
      old.map((p, i) => (i === index ? { ...p, [key]: value } : p)),
    );
  };

  const removePackage = (index: number) => {
    setPackages((old) => old.filter((_, i) => i !== index));
  };

  const setPopularPackage = (index: number) => {
    setPackages((old) =>
      old.map((p, i) => ({ ...p, is_popular: i === index })),
    );
  };

  const updateInclusion = (
    pkgIndex: number,
    inclusionIndex: number,
    value: string,
  ) => {
    setPackages((old) =>
      old.map((p, i) =>
        i === pkgIndex
          ? {
              ...p,
              inclusions: p.inclusions.map((inc, j) =>
                j === inclusionIndex ? value : inc,
              ),
            }
          : p,
      ),
    );
  };

  const addInclusion = (pkgIndex: number) => {
    setPackages((old) =>
      old.map((p, i) =>
        i === pkgIndex ? { ...p, inclusions: [...p.inclusions, ""] } : p,
      ),
    );
  };

  const removeInclusion = (pkgIndex: number, inclusionIndex: number) => {
    setPackages((old) =>
      old.map((p, i) =>
        i === pkgIndex
          ? {
              ...p,
              inclusions: p.inclusions.filter((_, j) => j !== inclusionIndex),
            }
          : p,
      ),
    );
  };

  // Validate individual wizard steps.
  const validateStep = (current = step) => {
    if (current === 0 && !selectedCategoryId) {
      return "Please choose one business category.";
    }

    if (current === 1 && name.trim().length < 2) {
      return "Business name must be at least 2 characters.";
    }

    if (current === 2) {
      if (!location.city.trim()) {
        return "Please enter your city.";
      }

      if (!location.country_code.trim() || location.country_code.length !== 2) {
        return "Enter a valid 2-letter country code.";
      }
    }

    if (current === 3) {
      if (uploadedImages.length < MIN_IMAGES) {
        return `Please upload at least ${MIN_IMAGES} images to continue.`;
      }

      if (uploadedImages.length > MAX_IMAGES) {
        return `You can upload a maximum of ${MAX_IMAGES} images.`;
      }
    }

    if (current === 5 && email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return "Please enter a valid contact email.";
    }

    if (current === 6) {
      if (packages.length > 5) {
        return "You can add up to 5 packages.";
      }

      for (const p of packages) {
        if (p.name.trim().length < 2) {
          return "Each package needs a name (at least 2 characters).";
        }

        if (!/^\d+(\.\d{1,2})?$/.test(p.price.trim())) {
          return "Package prices must be valid non-negative amounts.";
        }

        if (p.inclusions.some((x) => x.trim() === "")) {
          return "Please complete or remove empty package inclusions.";
        }
      }
    }

    return "";
  };

  const goNext = () => {
    if (uploadingImages) {
      setError("Please wait until your images finish uploading.");
      return;
    }

    const validation = validateStep();

    if (validation) {
      setError(validation);
      return;
    }

    setError("");
    setNotice("");
    setDirection("forward");
    setStep((s) => Math.min(7, s + 1));
  };

  const goBack = () => {
    if (submitting || uploadingImages) return;

    setError("");
    setNotice("");
    setDirection("back");
    setStep((s) => Math.max(0, s - 1));
  };

  const jumpTo = (target: number) => {
    if (target > step || submitting) return;

    setError("");
    setNotice("");
    setDirection("back");
    setStep(target);
  };

  // Create the listing once, then finalize images.
  // If finalization fails, retrying will NOT create another listing.
  const submitListing = async () => {
    const invalid = [0, 1, 2, 3, 5, 6].map(validateStep).find(Boolean);

    if (invalid) {
      setError(invalid);
      return;
    }

    if (uploadingImages) {
      setError("Please wait until your images finish uploading.");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      let vendorId = createdVendorId;

      // Only create the listing if it has not already been created.
      if (!vendorId) {
        const cleanedPackages = packages.map((p) => ({
          ...p,
          price: p.price.trim(),
          currency_code: p.currency_code || currency,
          inclusions: p.inclusions.map((x) => x.trim()).filter(Boolean),
        }));

        const selectedAttributes = attributes.flatMap((a) => {
          const value: any = attributeValues[a.id];

          if (
            value === undefined ||
            value === "" ||
            (Array.isArray(value) && value.length === 0)
          ) {
            return [];
          }

          return [{ attribute_id: a.id, value }];
        });

        const { data, error: rpcError } = await supabase.rpc(
          "create_vendor_listing_v2",
          {
            p_name: name.trim(),
            p_tagline: tagline.trim(),
            p_description: description.trim(),
            p_contact_email: email.trim(),
            p_contact_phone: phone.trim(),
            p_website_url: website.trim(),
            p_price_range: priceRange.trim(),
            p_currency_code: currency,
            p_category_id: selectedCategoryId,
            p_packages: cleanedPackages,
            p_location: {
              ...location,
              latitude: location.latitude || null,
              longitude: location.longitude || null,
            },
            p_attributes: selectedAttributes,
            p_social_links: Object.fromEntries(
              Object.entries(social)
                .filter(([, value]) => value.trim())
                .map(([key, value]) => [key, value.trim()]),
            ),
          },
        );

        if (rpcError) throw rpcError;

        const createdVendor = (data as any)?.[0];
        vendorId = createdVendor?.vendor_id;

        if (!vendorId) {
          throw new Error(
            "The listing response did not contain a vendor ID. Please contact support before submitting again.",
          );
        }

        // Keep the ID so a retry does not create a duplicate listing.
        setCreatedVendorId(vendorId);
      }

      // Finalize the temporary images.
      const finalizeResponse = await fetch("/api/listing-images/finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorId,
          filenames: uploadedImages.map((image) => image.id),
        }),
      });

      const finalizeResult = await finalizeResponse.json();

      if (!finalizeResponse.ok) {
        throw new Error(
          `Your listing has been created, but image finalization failed. You can retry without creating another listing. ${
            finalizeResult.error || ""
          }`,
        );
      }

      setNotice("Your listing has been submitted for review.");

      router.push("/dashboard/listings");
      router.refresh();
    } catch (e: any) {
      setError(
        e?.message || "We couldn't submit your listing. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMulti = (attributeId: string, optionValue: string) => {
    const current = Array.isArray(attributeValues[attributeId])
      ? (attributeValues[attributeId] as string[])
      : [];

    updateAttribute(
      attributeId,
      current.includes(optionValue)
        ? current.filter((v) => v !== optionValue)
        : [...current, optionValue],
    );
  };

  return (
    <main className={Style.listingWizard}>
      <div className={Style.wizardProgress}>
        <div
          style={{
            width: `${((step + 1) / stepTitles.length) * 100}%`,
          }}
        />
      </div>

      <section
        className={Style.wizardMain}
        key={step}
        data-direction={direction}
      >
        <div className={Style.stepMeta}>
          STEP {step + 1} OF {stepTitles.length}
        </div>

        <div className={Style.stepHeadingRow}>
          <div>
            <h2>
              {
                [
                  "What kind of business do you have?",
                  "Tell us about your business",
                  "Where are you based?",
                  "Show couples your work",
                  "What makes your business special?",
                  "How can couples contact you?",
                  "Set your pricing",
                  "Review your listing",
                ][step]
              }
            </h2>

            <p className={Style.stepSubtitle}>
              {
                [
                  "Choose one category that best describes your wedding business.",
                  "Make a great first impression with a clear name and description.",
                  "Add your business location so couples can discover you nearby.",
                  "Upload at least five photos of your business, products or services.",
                  "Select the features and services relevant to your category.",
                  "Add the details couples can use to reach and follow your business.",
                  "Add between one and five pricing packages, or share your general price range.",
                  "Check your details before sending your listing for review.",
                ][step]
              }
            </p>
          </div>

          <span className={Style.stepNumber}>
            {String(step + 1).padStart(2, "0")}
          </span>
        </div>

        {/* STEP 1: CATEGORY */}
        {step === 0 && (
          <div className={Style.categoryGrid}>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`${Style.categoryCard} ${
                  selectedCategoryId === category.id ? Style.selected : ""
                }`}
                onClick={() => {
                  setSelectedCategoryId(category.id);
                  setError("");
                  setDirection("forward");
                  setStep(1);
                }}
              >
                <span className={Style.categorySymbol}>
                  {category.name.toLowerCase().includes("venue") ? (
                    <FaHotel />
                  ) : category.name.toLowerCase().includes("cater") ? (
                    <IoFastFoodOutline />
                  ) : category.name.toLowerCase().includes("makeup") ? (
                    <MdFace4 />
                  ) : category.name.toLowerCase().includes("event") ? (
                    <IoIosMic />
                  ) : category.name.toLowerCase().includes("flor") ? (
                    "❀"
                  ) : category.name.toLowerCase().includes("cake") ? (
                    <MdCake />
                  ) : category.name.toLowerCase().includes("gown") ? (
                    "◇"
                  ) : category.name.toLowerCase().includes("photo") ? (
                    <ImCamera />
                  ) : category.name.toLowerCase().includes("sound") ? (
                    "♫"
                  ) : category.name.toLowerCase().includes("coordinator") ? (
                    <AiOutlineUsergroupAdd />
                  ) : (
                    "✧"
                  )}
                </span>

                <strong>{category.name}</strong>

                <span className={Style.categoryCheck}>
                  {selectedCategoryId === category.id ? "✓" : "→"}
                </span>

                {category.description && <small>{category.description}</small>}
              </button>
            ))}
          </div>
        )}

        {/* STEP 2: BUSINESS */}
        {step === 1 && (
          <div className={Style.formStack}>
            <label>
              Business name <span className={Style.required}>*</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bloom & Bliss Events"
                maxLength={120}
              />
            </label>

            <label>
              Short tagline
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="A short sentence that captures your business"
                maxLength={160}
              />
            </label>

            <label>
              Business description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell couples about your experience, style and what makes you different…"
                rows={6}
                maxLength={5000}
              />
            </label>

            <div className={Style.fieldHint}>
              Selected category: <b>{selectedCategory?.name || "—"}</b>{" "}
              <button
                type="button"
                className={Style.textButton}
                onClick={() => jumpTo(0)}
              >
                Change
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: LOCATION */}
        {step === 2 && (
          <div className={Style.formStack}>
            <label>
              Street address / venue address
              <input
                ref={addressInputRef}
                value={location.address_line}
                onChange={(e) => updateLocation("address_line", e.target.value)}
                placeholder="Start typing your address"
              />
            </label>

            <div className={Style.twoCol}>
              <label>
                City / Municipality <span className={Style.required}>*</span>
                <input
                  value={location.city}
                  onChange={(e) => updateLocation("city", e.target.value)}
                  placeholder="Quezon City"
                />
              </label>

              <label>
                Province / Region
                <input
                  value={location.region}
                  onChange={(e) => updateLocation("region", e.target.value)}
                  placeholder="Metro Manila"
                />
              </label>
            </div>

            <div className={Style.twoCol}>
              <label>
                Postal code
                <input
                  value={location.postal_code}
                  onChange={(e) =>
                    updateLocation("postal_code", e.target.value)
                  }
                  placeholder="1100"
                />
              </label>

              <label>
                Country code <span className={Style.required}>*</span>
                <input
                  value={location.country_code}
                  onChange={(e) =>
                    updateLocation("country_code", e.target.value.toUpperCase())
                  }
                  maxLength={2}
                  placeholder="PH"
                />
              </label>
            </div>

            <label className={Style.checkboxLine}>
              <input
                type="checkbox"
                checked={location.service_area_only}
                onChange={(e) =>
                  updateLocation("service_area_only", e.target.checked)
                }
              />{" "}
              I serve clients in an area and don't want to display a specific
              business address.
            </label>

            {location.latitude && location.longitude && (
              <div className={Style.coordinatesNote}>
                Location pinned: {Number(location.latitude).toFixed(5)},{" "}
                {Number(location.longitude).toFixed(5)}
              </div>
            )}

            {mapQuery && (
              <div className={Style.mapPreview}>
                <iframe
                  title="Business location map"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    mapQuery,
                  )}&output=embed`}
                />

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    mapQuery,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Google Maps ↗
                </a>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: IMAGE UPLOAD */}
        {step === 3 && (
          <div className={Style.formStack}>
            <div className={Style.imageUploadArea}>
              <div className={Style.imageUploadInfo}>
                <strong>Upload your business photos</strong>
                <p>
                  Add at least {MIN_IMAGES} photos. You can upload up to{" "}
                  {MAX_IMAGES} images.
                </p>
                <p>JPG, PNG or WebP · Maximum 5MB per image</p>
              </div>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageSelection}
                disabled={
                  uploadingImages || uploadedImages.length >= MAX_IMAGES
                }
              />

              <button
                type="button"
                className={Style.addPackage}
                onClick={() => imageInputRef.current?.click()}
                disabled={
                  uploadingImages || uploadedImages.length >= MAX_IMAGES
                }
              >
                {uploadingImages ? "Uploading images…" : "＋ Choose images"}
              </button>

              <div className={Style.imageUploadCount}>
                {uploadedImages.length} / {MAX_IMAGES} images uploaded
              </div>

              <div className={Style.imageUploadProgress}>
                <div
                  style={{
                    width: `${Math.min(
                      (uploadedImages.length / MIN_IMAGES) * 100,
                      100,
                    )}%`,
                  }}
                />
              </div>

              {uploadedImages.length < MIN_IMAGES && (
                <p className={Style.fieldHint}>
                  Upload {MIN_IMAGES - uploadedImages.length} more image(s) to
                  continue.
                </p>
              )}

              {uploadedImages.length >= MIN_IMAGES && (
                <p className={Style.fieldHint}>
                  You have uploaded enough images to continue.
                </p>
              )}
            </div>

            {uploadedImages.length > 0 && (
              <div className={Style.uploadedImageGrid}>
                {uploadedImages.map((image, index) => (
                  <div className={Style.uploadedImageItem} key={image.id}>
                    <img src={image.preview} alt={image.name} />

                    <span className={Style.uploadedImageNumber}>
                      {index + 1}
                    </span>

                    <button
                      type="button"
                      className={Style.removeUploadedImage}
                      onClick={() => removeUploadedImage(image)}
                      disabled={uploadingImages || submitting}
                      aria-label={`Remove ${image.name}`}
                    >
                      ×
                    </button>

                    <span className={Style.uploadedImageName}>
                      {image.name}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!uploadedImages.length && (
              <div className={Style.emptyState}>
                <strong>No images uploaded yet.</strong>
                <p>Your photos will help couples see your work and services.</p>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: AMENITIES */}
        {step === 4 && (
          <div className={Style.formStack}>
            {loadingAttributes && (
              <div className={Style.loadingState}>
                Loading {selectedCategory?.name} attributes…
              </div>
            )}

            {!loadingAttributes && attributes.length === 0 && (
              <div className={Style.emptyState}>
                <strong>No custom attributes have been configured yet.</strong>
                <p>
                  You can continue. An administrator can add category-specific
                  options later.
                </p>
              </div>
            )}

            {!loadingAttributes &&
              attributes.map((attribute) => (
                <div className={Style.attributeField} key={attribute.id}>
                  <div className={Style.attributeTitle}>
                    {attribute.name}
                    {attribute.is_required && (
                      <span className={Style.required}> *</span>
                    )}
                  </div>

                  {attribute.help_text && (
                    <p className={Style.fieldHint}>{attribute.help_text}</p>
                  )}

                  {attribute.input_type === "multiselect" && (
                    <div className={Style.optionGrid}>
                      {attribute.options.map((option) => {
                        const checked = (
                          (attributeValues[attribute.id] as string[]) || []
                        ).includes(option.value);

                        return (
                          <button
                            type="button"
                            key={option.id}
                            className={`${Style.optionChip} ${
                              checked ? Style.active : ""
                            }`}
                            onClick={() =>
                              toggleMulti(attribute.id, option.value)
                            }
                          >
                            {checked ? "✓ " : "+ "}
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {(attribute.input_type === "select" ||
                    attribute.input_type === "dropdown") && (
                    <select
                      value={String(attributeValues[attribute.id] ?? "")}
                      onChange={(e) =>
                        updateAttribute(attribute.id, e.target.value)
                      }
                    >
                      <option value="">Choose…</option>
                      {attribute.options.map((o) => (
                        <option key={o.id} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {attribute.input_type === "boolean" && (
                    <label className={Style.checkboxLine}>
                      <input
                        type="checkbox"
                        checked={Boolean(attributeValues[attribute.id])}
                        onChange={(e) =>
                          updateAttribute(attribute.id, e.target.checked)
                        }
                      />{" "}
                      Yes
                    </label>
                  )}

                  {!["multiselect", "select", "dropdown", "boolean"].includes(
                    attribute.input_type,
                  ) && (
                    <input
                      type={
                        attribute.input_type === "number" ? "number" : "text"
                      }
                      value={String(attributeValues[attribute.id] ?? "")}
                      onChange={(e) =>
                        updateAttribute(attribute.id, e.target.value)
                      }
                      placeholder={`Enter ${attribute.name.toLowerCase()}`}
                    />
                  )}
                </div>
              ))}
          </div>
        )}

        {/* STEP 6: CONTACT */}
        {step === 5 && (
          <div className={Style.formStack}>
            <label>
              Business email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hello@yourbusiness.com"
              />
            </label>

            <label>
              Phone number
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+63 9XX XXX XXXX"
              />
            </label>

            <label>
              Website
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourbusiness.com"
              />
            </label>

            <div className={Style.sectionDivider}>
              <span>Social media</span>
            </div>

            <label>
              Facebook
              <input
                type="url"
                value={social.facebook}
                onChange={(e) =>
                  setSocial((s) => ({
                    ...s,
                    facebook: e.target.value,
                  }))
                }
                placeholder="https://facebook.com/yourbusiness"
              />
            </label>

            <label>
              Instagram
              <input
                type="url"
                value={social.instagram}
                onChange={(e) =>
                  setSocial((s) => ({
                    ...s,
                    instagram: e.target.value,
                  }))
                }
                placeholder="https://instagram.com/yourbusiness"
              />
            </label>

            <label>
              TikTok
              <input
                type="url"
                value={social.tiktok}
                onChange={(e) =>
                  setSocial((s) => ({
                    ...s,
                    tiktok: e.target.value,
                  }))
                }
                placeholder="https://tiktok.com/@yourbusiness"
              />
            </label>

            <label>
              X
              <input
                type="url"
                value={social.x}
                onChange={(e) =>
                  setSocial((s) => ({
                    ...s,
                    x: e.target.value,
                  }))
                }
                placeholder="https://x.com/yourbusiness"
              />
            </label>
          </div>
        )}

        {/* STEP 7: PRICING */}
        {step === 6 && (
          <div className={Style.formStack}>
            <div className={Style.packagesIntro}>
              <p>
                Build clear pricing options for couples. Add up to five
                packages, then edit or remove them whenever you need.
              </p>
              <span>{packages.length}/5 packages</span>
            </div>

            <article className={Style.packageEditor}>
              <div className={Style.packageTop}>
                <h3>General Pricing</h3>
              </div>

              <p>Provide an estimated price range for your services.</p>

              <div className={Style.twoCol}>
                <label>
                  Currency
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="PHP">PHP - Philippine Peso</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="AUD">AUD - Australian Dollar</option>
                    <option value="SGD">SGD - Singapore Dollar</option>
                  </select>
                </label>

                <label>
                  General Price Range
                  <input
                    type="text"
                    maxLength={100}
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value)}
                    placeholder="e.g. ₱15,000 - ₱50,000"
                  />
                </label>
              </div>
            </article>

            {packages.map((pkg, index) => (
              <article className={Style.packageEditor} key={index}>
                <div className={Style.packageTop}>
                  <h3>Package {index + 1}</h3>

                  <button
                    type="button"
                    className={Style.removeButton}
                    onClick={() => removePackage(index)}
                  >
                    Remove
                  </button>
                </div>

                <label>
                  Package name
                  <input
                    value={pkg.name}
                    onChange={(e) =>
                      updatePackage(index, "name", e.target.value)
                    }
                    placeholder="e.g. Essential Wedding Package"
                  />
                </label>

                <div className={Style.twoCol}>
                  <label>
                    Price
                    <input
                      inputMode="decimal"
                      value={pkg.price}
                      onChange={(e) =>
                        updatePackage(index, "price", e.target.value)
                      }
                      placeholder="25000"
                    />
                  </label>

                  <label>
                    Pricing type
                    <select
                      value={pkg.price_type}
                      onChange={(e) =>
                        updatePackage(index, "price_type", e.target.value)
                      }
                    >
                      <option value="fixed">Fixed price</option>
                      <option value="starting_from">Starting from</option>
                    </select>
                  </label>
                </div>

                <label>
                  Duration / coverage
                  <input
                    value={pkg.duration}
                    onChange={(e) =>
                      updatePackage(index, "duration", e.target.value)
                    }
                    placeholder="e.g. 8 hours, full day"
                  />
                </label>

                <label>
                  Description
                  <textarea
                    rows={3}
                    value={pkg.description}
                    onChange={(e) =>
                      updatePackage(index, "description", e.target.value)
                    }
                    placeholder="Describe what's included in this package"
                  />
                </label>

                <div className={Style.inclusions}>
                  <div className={Style.inclusionHeading}>What's included</div>

                  {pkg.inclusions.map((inc, j) => (
                    <div className={Style.inclusionRow} key={j}>
                      <input
                        value={inc}
                        onChange={(e) =>
                          updateInclusion(index, j, e.target.value)
                        }
                        placeholder="Add an inclusion"
                      />

                      <button
                        type="button"
                        aria-label="Remove inclusion"
                        onClick={() => removeInclusion(index, j)}
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    className={Style.textButton}
                    onClick={() => addInclusion(index)}
                  >
                    + Add inclusion
                  </button>
                </div>

                <label
                  className={`${Style.checkboxLine} ${Style.popularCheck}`}
                >
                  <input
                    type="checkbox"
                    checked={pkg.is_popular}
                    onChange={() => setPopularPackage(index)}
                  />{" "}
                  Mark as popular package
                </label>
              </article>
            ))}

            {packages.length < 5 && (
              <button
                type="button"
                className={Style.addPackage}
                onClick={addPackage}
              >
                ＋ Add pricing package
              </button>
            )}

            {!packages.length && (
              <div className={Style.emptyState}>
                No pricing packages yet. You can continue and provide your
                general price range.
              </div>
            )}
          </div>
        )}

        {/* STEP 8: REVIEW */}
        {step === 7 && (
          <div className={Style.reviewStack}>
            <ReviewSection title="Category" onEdit={() => jumpTo(0)}>
              <p>{selectedCategory?.name || "Not selected"}</p>
            </ReviewSection>

            <ReviewSection title="Business details" onEdit={() => jumpTo(1)}>
              <h3>{name || "Business name"}</h3>
              {tagline && <p>{tagline}</p>}
              {description && (
                <p className={Style.reviewDescription}>{description}</p>
              )}
            </ReviewSection>

            <ReviewSection title="Location" onEdit={() => jumpTo(2)}>
              <p>
                {[
                  location.address_line,
                  location.city,
                  location.region,
                  location.postal_code,
                  location.country_code,
                ]
                  .filter(Boolean)
                  .join(", ") || "No address added"}
              </p>

              {location.service_area_only && (
                <small>Service-area business</small>
              )}
            </ReviewSection>

            <ReviewSection
              title={`Images (${uploadedImages.length})`}
              onEdit={() => jumpTo(3)}
            >
              <div className={Style.reviewImageGrid}>
                {uploadedImages.map((image) => (
                  <img key={image.id} src={image.preview} alt={image.name} />
                ))}
              </div>
            </ReviewSection>

            <ReviewSection title="Attributes" onEdit={() => jumpTo(4)}>
              {attributes.filter((a) => {
                const v: any = attributeValues[a.id];

                return v !== "" && v != null && (!Array.isArray(v) || v.length);
              }).length ? (
                attributes
                  .filter((a) => {
                    const v: any = attributeValues[a.id];

                    return (
                      v !== "" && v != null && (!Array.isArray(v) || v.length)
                    );
                  })
                  .map((a) => (
                    <p key={a.id}>
                      <b>{a.name}:</b>{" "}
                      {Array.isArray(attributeValues[a.id])
                        ? (attributeValues[a.id] as string[]).join(", ")
                        : String(attributeValues[a.id])}
                    </p>
                  ))
              ) : (
                <p>No attributes selected</p>
              )}
            </ReviewSection>

            <ReviewSection title="Contact" onEdit={() => jumpTo(5)}>
              <p>
                {email || "No email"} · {phone || "No phone"}
              </p>

              {website && <p>{website}</p>}

              <div className={Style.reviewSocials}>
                {Object.entries(social)
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <p key={k}>
                      {k}: {v}
                    </p>
                  ))}
              </div>
            </ReviewSection>

            <ReviewSection
              title={`Pricing packages (${packages.length})`}
              onEdit={() => jumpTo(6)}
            >
              <p>
                General range: {priceRange || "Not specified"} {currency}
              </p>

              {packages.length ? (
                packages.map((p, i) => (
                  <p key={i}>
                    <b>{p.name}</b> —{" "}
                    {p.price ? `${currency} ${p.price}` : "Price not entered"}
                    {p.is_popular ? " · Popular" : ""}
                  </p>
                ))
              ) : (
                <p>No pricing packages added</p>
              )}
            </ReviewSection>

            <div className={Style.reviewNote}>
              <strong>Ready to submit?</strong>
              <p>
                Your listing will be submitted as pending and reviewed before it
                becomes publicly visible.
              </p>
            </div>

            {createdVendorId && (
              <div className={Style.wizardNotice}>
                Your listing has already been created. If image finalization
                failed, you can retry submission without creating another
                listing.
              </div>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className={Style.wizardError}>
            {error}
          </div>
        )}

        {notice && <div className={Style.wizardNotice}>{notice}</div>}
      </section>

      <footer className={Style.wizardFooter}>
        <button
          type="button"
          className={Style.backButton}
          onClick={
            step === 0 ? () => router.push("/dashboard/listings") : goBack
          }
          disabled={submitting || uploadingImages}
        >
          {step === 0 ? "Cancel" : "Back"}
        </button>

        {step < 7 ? (
          <button
            type="button"
            className={Style.primaryButton}
            onClick={goNext}
            disabled={submitting || uploadingImages}
          >
            {uploadingImages
              ? "Uploading…"
              : step === 6
                ? "Review listing"
                : "Continue"}
            <span>→</span>
          </button>
        ) : (
          <button
            type="button"
            className={Style.primaryButton}
            disabled={submitting || uploadingImages}
            onClick={submitListing}
          >
            {submitting
              ? "Submitting…"
              : createdVendorId
                ? "Retry image finalization"
                : "Submit for review"}
            <span>→</span>
          </button>
        )}
      </footer>
    </main>
  );
}

function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <article className={Style.reviewSection}>
      <header>
        <h2>{title}</h2>

        <button type="button" className={Style.reviewEdit} onClick={onEdit}>
          Edit
        </button>
      </header>

      {children}
    </article>
  );
}

declare global {
  interface Window {
    google?: any;
  }
}
