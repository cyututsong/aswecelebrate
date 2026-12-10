import { createClient } from "@/lib/supabase/server";
import NewListingForm from "./NewListingForm";

export default async function NewListingPage() {
  const supabase = await createClient();

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("name");

  if (error) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <p className="text-red-600">Unable to load listing categories.</p>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <NewListingForm categories={categories ?? []} />
    </main>
  );
}
