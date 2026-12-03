import { createClient } from "@/lib/supabase/server";
import NewListingForm from "./NewListingForm";

export default async function NewListingPage() {
  const supabase = await createClient();

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">
          Unable to load listing categories
        </h1>
        <p className="mt-2 text-sm text-gray-500">Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-8">
        <p className="font-accent text-accent">Grow your business</p>
        <h1 className="font-heading text-3xl font-bold text-[#111111]">
          Add a new listing
        </h1>
        <p className="mt-2 text-gray-600">
          Tell couples about your wedding or event services.
        </p>
      </div>

      <NewListingForm categories={categories ?? []} />
    </div>
  );
}
