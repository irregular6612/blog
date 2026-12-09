import NoteBody from "../../components/NoteBody"
import type { QuartzPageTypePluginInstance } from "../types"

export const notePage: QuartzPageTypePluginInstance = {
  name: "Note",
  priority: 1,
  match: ({ fileData }) => fileData.relativePath?.toLowerCase().endsWith(".md") ?? false,
  layout: "note",
  body: () => NoteBody,
}
