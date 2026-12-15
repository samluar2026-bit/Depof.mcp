import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";
import { assertSafeFilePath } from "./security.js";

const supabase = createClient(config.supabaseUrl, config.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

function assertAllowedSpace(spaceId: string): void {
  if (!config.allowedSpaceIds.has(spaceId)) {
    throw new Error("This MCP token is not authorized for that Depof space.");
  }
}

export async function listSpaces() {
  if (config.allowedSpaceIds.size === 0) return [];
  const { data, error } = await supabase
    .from("spaces")
    .select("id,name,owner_name,created_at")
    .in("id", [...config.allowedSpaceIds])
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getSpace(spaceId: string) {
  assertAllowedSpace(spaceId);
  const { data, error } = await supabase
    .from("spaces")
    .select("id,name,owner_name,created_at")
    .eq("id", spaceId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Depof space not found.");
  return data;
}

export async function listFiles(spaceId: string) {
  await getSpace(spaceId);
  const { data, error } = await supabase
    .from("files")
    .select("id,path,is_folder,updated_at")
    .eq("space_id", spaceId)
    .order("path", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function readFile(spaceId: string, path: string) {
  await getSpace(spaceId);
  const safePath = assertSafeFilePath(path);
  const { data, error } = await supabase
    .from("files")
    .select("id,path,is_folder,content,updated_at")
    .eq("space_id", spaceId)
    .eq("path", safePath)
    .eq("is_folder", false)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("File not found.");
  return data;
}

export async function editFile(spaceId: string, path: string, content: string) {
  const file = await readFile(spaceId, path);
  if (content.length > 1_000_000) throw new Error("File exceeds the 1 MB limit.");
  const { error } = await supabase.rpc("save_file_version", {
    p_file_id: file.id,
    p_space_id: spaceId,
    p_content: content,
  });
  if (error) throw new Error(error.message);
  return { path: file.path, updated: true };
}

export async function createFile(spaceId: string, path: string, content: string) {
  await getSpace(spaceId);
  const safePath = assertSafeFilePath(path);
  if (content.length > 1_000_000) throw new Error("File exceeds the 1 MB limit.");
  const { data, error } = await supabase
    .from("files")
    .insert({ space_id: spaceId, path: safePath, is_folder: false, content })
    .select("id,path")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteFile(spaceId: string, path: string, confirmation: string) {
  await getSpace(spaceId);
  const safePath = assertSafeFilePath(path);
  if (confirmation !== safePath) {
    throw new Error("Deletion not confirmed. Set confirm_path to the exact file path.");
  }
  const { data, error } = await supabase
    .from("files")
    .delete()
    .eq("space_id", spaceId)
    .eq("path", safePath)
    .eq("is_folder", false)
    .select("id,path")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("File not found or not deletable.");
  return { deleted: data.path };
}