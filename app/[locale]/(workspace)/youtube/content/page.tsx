"use client";

import {errorCopy} from '@/i18n/errors';

import {useCopy} from '@/i18n/copy';
import WorkspacePageHeader from "@/app/components/workspace/WorkspacePageHeader";


import { ownerFetch as fetch } from '@/app/lib/ownerStorage';
import WorkspaceLoading from "@/app/components/WorkspaceLoading";

import { ownerDrafts } from '@/app/lib/ownerStorage';

import React, { useEffect, useState } from "react";
import {Link} from '@/i18n/navigation';
import {useRouter} from '@/i18n/navigation';
import { FiArrowLeft, FiAlertCircle, FiSave, FiCheck, FiCopy, FiMic, FiSearch } from "react-icons/fi";
import { Button, IconButton } from "@/components/ui";
import FlowBatchGenerator from "./components/FlowBatchGenerator";

type ContentItem = {
  id: string;
  type: "short" | "long_video";
  title: string;
  description: string;
  script: string;
  search_keywords: string;
  status: string;
  original_ref: any;
};

export default function YouTubeContentPage() {
  const copy = useCopy();


  const [template, setTemplate] = useState<any>(null);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingItems, setDownloadingItems] = useState<{ [key: string]: boolean }>({});
  const [selectedFlowItemIds, setSelectedFlowItemIds] = useState<string[]>([]);

  const router = useRouter();

  const handleSendToVoice = (text: string, type?: string, title?: string) => {
    const contentText = text?.trim();
    if (!contentText) {
      alert(copy("No script or text available for voiceover."));
      return;
    }
    if (typeof window !== "undefined") {
      ownerDrafts.removeItem("pending_voice_template_id");
      ownerDrafts.removeItem("pending_voice_item_id");
      ownerDrafts.setItem("pending_voice_script", contentText);
      if (type) {
        ownerDrafts.setItem("pending_voice_format", type === "long_video" ? "long" : "short");
      }
      if (title) {
        ownerDrafts.setItem("pending_voice_title", title);
      }
    }
    router.push("/admin?from=content");
  };


  const formatKeywords = (keywords: any) => {
    if (!Array.isArray(keywords)) {
      if (typeof keywords === "string") return keywords;
      return "";
    }
    return keywords
      .map((k: any) => {
        if (typeof k === "string") return k.trim();
        if (typeof k === "object" && k.keyword) return k.keyword.trim();
        return "";
      })
      .filter(Boolean)
      .join(", ");
  };

  const fetchContent = async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/templates?id=${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch template");

      const fetchedTemplate = data.template;
      setTemplate(fetchedTemplate);

      const strategy = fetchedTemplate.json_data?.content_strategy;
      const parsedItems: ContentItem[] = [];

      if (strategy) {
        const keys = Object.keys(strategy);
        const longVideoKeys = keys.filter(k => k.startsWith('long_video') || k.includes('long_video'));

        longVideoKeys.forEach((key, index) => {
          let lvObj = strategy[key];
          if (Array.isArray(lvObj)) {
            lvObj = lvObj[0]; // Take first item if it's an array
          }
          if (lvObj) {
            parsedItems.push({
              id: lvObj.id || `long_${index + 1}`,
              type: "long_video",
              title: lvObj.title || lvObj.topic || `Untitled Long Video ${index + 1}`,
              description: lvObj.description || "No description",
              script: lvObj.script || "No script",
              search_keywords: formatKeywords(
                lvObj.search_keywords ||
                lvObj.media_search_keywords ||
                lvObj.keywords
              ),
              status: lvObj.status || "pending",
              original_ref: lvObj,
            });
          }
        });

        if (Array.isArray(strategy.shorts)) {
          strategy.shorts.forEach((short: any, index: number) => {
            parsedItems.push({
              id: short.id || `short_${index}`,
              type: "short",
              title: short.title || `Untitled Short ${index + 1}`,
              description: short.description || "No description",
              script: short.script || "No script",
              search_keywords: formatKeywords(
                short.search_keywords || short.media_search_keywords || short.keywords
              ),
              status: short.status || "pending",
              original_ref: short,
            });
          });
        }
      }

      setItems(parsedItems);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (id) {
      fetchContent(id);
    } else {
      setError(copy("No Template ID provided"));
      setIsLoading(false);
    }
  }, [copy]);

  const handleCopy = (text: string, id: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStatusChange = (itemId: string, newStatus: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          item.original_ref.status = newStatus;
          return { ...item, status: newStatus };
        }
        return item;
      })
    );
  };

  const handleFetchByKeywords = async (item: ContentItem) => {
    let keywords: { keyword: string; quantity_to_download?: number }[] = [];

    const searchKeywords =
      item.original_ref?.search_keywords || item.original_ref?.media_search_keywords;

    if (Array.isArray(searchKeywords)) {
      searchKeywords.forEach((k) => {
        if (typeof k === "object" && k.keyword) {
          keywords.push({ keyword: k.keyword, quantity_to_download: k.quantity_to_download });
        } else if (typeof k === "string") {
          keywords.push({ keyword: k.trim() });
        }
      });
    } else {
      Object.entries(item.original_ref).forEach(([key, val]) => {
        if (key.toLowerCase().includes("keyword")) {
          if (typeof val === "string") {
            val.split(",").forEach((s) => keywords.push({ keyword: s.trim() }));
          } else if (Array.isArray(val)) {
            val.forEach((v) => {
              if (typeof v === "string") keywords.push({ keyword: v.trim() });
            });
          }
        }
      });
    }

    keywords = keywords.filter((k) => k.keyword && k.keyword.length > 0);

    if (keywords.length === 0) {
      alert(copy("No search keywords found in this item."));
      return;
    }

    setDownloadingItems((prev) => ({ ...prev, [`${item.id}_keywords`]: true }));

    try {
      const filters = {
        orientation: item.type === "long_video" ? "landscape" : "portrait",
        image_type: "video",
      };

      const res = await fetch(`/api/media/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: item.id,
          template_id: template?.id,
          keywords,
          filters,
        }),
      });

      if (!res.ok) throw new Error(copy("Failed to start keyword search"));

      alert(copy("Keyword media search started in the background!"));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to start background search");
    } finally {
      setTimeout(() => {
        setDownloadingItems((prev) => ({ ...prev, [`${item.id}_keywords`]: false }));
      }, 3000);
    }
  };

  const saveChanges = async () => {
    if (!template) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/templates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: template.id,
          json_data: template.json_data,
        }),
      });

      if (!res.ok) throw new Error(copy("Failed to save changes"));

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <WorkspaceLoading />
    );
  }

  if (error) {
    return (
      <>
        <WorkspacePageHeader title={copy("YouTube Content Strategy")} />
        <div className="space-y-4">
          <Link
            href="/youtube/templates"
            className="inline-flex items-center gap-2 text-sm text-red-600 hover:underline"
          >
            <FiArrowLeft /> {copy(" Back to YouTube Strategies")}</Link>
          <div className="flex items-center gap-2 p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
            <FiAlertCircle className="w-5 h-5" />
            <p>{errorCopy(error, copy)}</p>
          </div>
        </div>
      </>
    );
  }

  const mainTitle = template?.json_data?.content_strategy?.long_video?.title || template?.json_data?.topic || "YouTube Content Strategy";

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/youtube/templates"
            className="inline-flex items-center gap-2 text-sm text-[#c83a2a] hover:underline mb-1 font-medium"
          >
            <FiArrowLeft /> {copy(" Back to YouTube Strategies")}</Link>
          <WorkspacePageHeader title={mainTitle} />
          <p className="text-slate-500 font-mono text-xs">
            {copy("Template: #")}{template.id.split("_")[1]?.substring(0, 8) || template.id} • {items.length} {copy(" Videos")}</p>
        </div>

        <Button
          onClick={saveChanges}
          disabled={isSaving}
          isLoading={isSaving}
          size="md"
          variant="primary"
          className={saveSuccess ? "!bg-emerald-600 hover:!bg-emerald-700 text-white" : ""}
          icon={saveSuccess ? <FiCheck className="w-4 h-4" /> : <FiSave className="w-4 h-4" />}
          hideTextOnMobile={true}
        >
          {saveSuccess ? copy("Changes Saved!") : copy("Save Status Changes")}
        </Button>
      </div>

      <FlowBatchGenerator
        items={items}
        selectedIds={selectedFlowItemIds}
        onSelectionChange={setSelectedFlowItemIds}
      />

      {/* Video Format Legend */}
      <div className="flex items-center gap-5 px-1 pb-1">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="w-3.5 h-3.5 rounded bg-orange-100 border border-orange-300"></span> {copy(" Short Videos")}</span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-300"></span> {copy(" Long Videos")}</span>
      </div>

      {/* Structured Video Strategy Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-600 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-4 font-semibold w-10" scope="col">
                  <span className="sr-only">{copy("Select")}</span>
                </th>
                <th className="px-4 py-4 font-semibold w-[20%]">{copy("Title")}</th>
                <th className="px-4 py-4 font-semibold w-[25%]">{copy("Description")}</th>
                <th className="px-4 py-4 font-semibold w-[25%]">{copy("Script")}</th>
                <th className="px-2 py-4 font-semibold text-right w-28">{copy("Status")}</th>
                <th className="px-4 py-4 font-semibold text-center w-24">{copy("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    {copy("No video content strategy found in this template.")}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className={`transition-colors ${item.status === "published"
                      ? "bg-emerald-50/50 hover:bg-emerald-50/80"
                      : item.type === "short"
                        ? "bg-orange-50/30 hover:bg-orange-50/60"
                        : "bg-slate-50/40 hover:bg-slate-100/60"
                      }`}
                  >
                    <td className="px-3 py-4 align-top">
                      <input
                        type="checkbox"
                        aria-label={copy("Select {v0} for Flow batch", {v0: item.title})}
                        checked={selectedFlowItemIds.includes(item.id)}
                        disabled={!item.script?.trim()}
                        onChange={(event) => setSelectedFlowItemIds((current) =>
                          event.target.checked
                            ? [...current, item.id]
                            : current.filter((id) => id !== item.id)
                        )}
                        className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#c83a2a] disabled:opacity-40"
                      />
                    </td>
                    {/* Title */}
                    <td className="px-4 py-4 align-top group relative">
                      <div className="relative">
                        <Link
                          href={`/youtube/content/detail?templateId=${template.id}&itemId=${item.id}`}
                          className="font-semibold text-slate-900 hover:text-[#c83a2a] break-words text-left line-clamp-3 pr-6 transition-colors"
                          title={copy("Click to view full details")}
                        >
                          {item.title}
                        </Link>
                        <IconButton
                          icon={copiedId === `${item.id}-title` ? <FiCheck className="w-3.5 h-3.5 text-emerald-500" /> : <FiCopy className="w-3.5 h-3.5" />}
                          title={copy("Copy Title")}
                          size="xs"
                          variant="ghost"
                          onClick={() => handleCopy(item.title, `${item.id}-title`)}
                          className="absolute top-0 -right-2 opacity-0 group-hover:opacity-100"
                        />
                      </div>
                    </td>

                    {/* Description */}
                    <td className="px-4 py-4 align-top group relative">
                      <div className="relative">
                        <p
                          className="text-slate-600 text-xs line-clamp-3 pr-6 leading-relaxed break-words"
                          title={item.description}
                        >
                          {item.description}
                        </p>
                        <IconButton
                          icon={copiedId === `${item.id}-desc` ? <FiCheck className="w-3.5 h-3.5 text-emerald-500" /> : <FiCopy className="w-3.5 h-3.5" />}
                          title={copy("Copy Description")}
                          size="xs"
                          variant="ghost"
                          onClick={() => handleCopy(item.description, `${item.id}-desc`)}
                          className="absolute top-0 -right-2 opacity-0 group-hover:opacity-100"
                        />
                      </div>
                    </td>

                    {/* Script */}
                    <td className="px-4 py-4 align-top group relative">
                      <div className="relative">
                        <p
                          className="text-slate-600 text-xs line-clamp-3 pr-6 leading-relaxed break-words font-mono"
                          title={item.script}
                        >
                          {item.script}
                        </p>
                        <IconButton
                          icon={copiedId === `${item.id}-script` ? <FiCheck className="w-3.5 h-3.5 text-emerald-500" /> : <FiCopy className="w-3.5 h-3.5" />}
                          title={copy("Copy Script")}
                          size="xs"
                          variant="ghost"
                          onClick={() => handleCopy(item.script, `${item.id}-script`)}
                          className="absolute top-0 -right-2 opacity-0 group-hover:opacity-100"
                        />
                      </div>
                    </td>

                    {/* Status Dropdown */}
                    <td className="px-2 py-4 align-top text-right w-28">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        className="text-xs font-semibold border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#ff9b8f]/25 focus:border-[#ff9b8f] w-full cursor-pointer shadow-2xs bg-white text-slate-800"
                      >
                        <option value="pending">{copy("Pending")}</option>
                        <option value="draft">{copy("Draft")}</option>
                        <option value="completed">{copy("Completed")}</option>
                        <option value="published">{copy("Published")}</option>
                      </select>
                    </td>

                    {/* Actions: Generate Media & Voice */}
                    <td className="px-4 py-4 align-top text-right w-24">
                      <div className="flex gap-2 items-center justify-end">
                        <IconButton
                          icon={<FiMic className="w-3.5 h-3.5" />}
                          title={copy("Generate Voice")}
                          size="sm"
                          variant="primary"
                          disabled={!item.script && !item.description}
                          onClick={() =>
                            handleSendToVoice(item.script || item.description, item.type, item.title)
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
