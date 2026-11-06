"use client";

import {useLocale} from 'next-intl';
import {languageTags, type Locale} from '@/i18n/routing';
import {errorCopy} from '@/i18n/errors';

import {useCopy, type Copy} from '@/i18n/copy';

import WorkspacePageHeader from "@/app/components/workspace/WorkspacePageHeader";


import { ownerFetch as fetch } from '@/app/lib/ownerStorage';
import WorkspaceLoading from "@/app/components/WorkspaceLoading";

import React, { useEffect, useState } from "react";
import {Link} from '@/i18n/navigation';
import { FiTrash2, FiAlertCircle, FiVideo, FiPlus } from "react-icons/fi";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { detectTemplatePlatform } from "@/lib/platformDetector";

type Template = {
  id: string;
  json_data: any;
  status: string;
  confirmed_by_email: string | null;
  view_count: number;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

const extractYouTubeInfo = (jsonData: any, copy: Copy) => {
  if (!jsonData || typeof jsonData !== "object") {
    return { title: copy("Unknown YouTube Strategy"), channel: copy("Unknown Channel"), contentInfo: copy("No data"), statuses: [] };
  }

  let title = jsonData?.general_information?.main_title || jsonData?.channel_info?.main_title || jsonData?.main_title || jsonData?.title || jsonData?.topic || copy("Untitled Video Strategy");
  let channel = jsonData?.general_information?.channel_name || jsonData?.general_information?.general_name || jsonData?.channel_info?.channel_name || jsonData?.channel_name || jsonData?.channel || copy("YouTube Channel");

  const contentParts = [];
  const statuses: string[] = [];
  const strategy = jsonData?.content_strategy;

  if (strategy?.shorts && Array.isArray(strategy.shorts)) {
    contentParts.push(copy("{v0} Shorts", {v0: strategy.shorts.length}));
    strategy.shorts.forEach((short: any) => {
      statuses.push(short.status || "pending");
    });
  }

  if (strategy) {
    const keys = Object.keys(strategy);
    const longVideoKeys = keys.filter(k => k.startsWith('long_video') || k.includes('long_video'));
    if (longVideoKeys.length > 0) {
      const longVideoCount = longVideoKeys.length;
      contentParts.push(copy('{v0, plural, one {# Long Video} other {# Long Videos}}', {v0: longVideoCount}));
      longVideoKeys.forEach(k => {
        const lv = strategy[k];
        const status = Array.isArray(lv) ? lv[0]?.status : lv?.status;
        statuses.push(status || "pending");
      });
      // also if we didn't find a title above, try to extract from the first long video
      if (title === copy("Untitled Video Strategy")) {
        const firstLv = strategy[longVideoKeys[0]];
        const lvObj = Array.isArray(firstLv) ? firstLv[0] : firstLv;
        if (lvObj?.title || lvObj?.topic) {
          title = lvObj.title || lvObj.topic;
        }
      }
    } else if (strategy.long_video) {
      // Fallback to legacy single object check
      contentParts.push(copy("1 Long Video"));
      const lvObj = Array.isArray(strategy.long_video) ? strategy.long_video[0] : strategy.long_video;
      statuses.push(lvObj?.status || "pending");
    }
  }

  return {
    title: title.length > 55 ? title.substring(0, 55) + "..." : title,
    channel,
    contentInfo: contentParts.length > 0 ? contentParts.join(", ") : copy("Video Strategy"),
    statuses,
  };
};

export default function YouTubeTemplatesPage() {
  const copy = useCopy();
  const language = useLocale();
  const localeTag = languageTags[language as Locale];


  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  const fetchTemplates = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/templates");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch templates");

      const allTemplates: Template[] = data.templates || [];
      // Filter for YouTube templates only
      const ytTemplates = allTemplates.filter((t) => detectTemplatePlatform(t.json_data) === "youtube");
      setTemplates(ytTemplates);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const confirmDelete = async () => {
    if (!templateToDelete) return;
    const id = templateToDelete;
    setIsDeleting(true);
    setDeleteSuccess(false);

    try {
      const res = await fetch(`/api/templates?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        setDeleteSuccess(true);
        setTimeout(() => {
          setDeleteSuccess(false);
          setTemplateToDelete(null);
        }, 1500);
      }
    } catch (err) {
      console.error("Failed to delete", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: string, statusesList: string[] = []) => {
    const total = statusesList.length;
    const completed = statusesList.filter(s => s.toLowerCase() === 'completed' || s.toLowerCase() === 'published').length;
    const percent = total > 0 ? (completed / total) * 100 : 0;
    const finalPercent = (status.toLowerCase() === "published" || status.toLowerCase() === "completed") ? 100 : percent;

    const getStyle = (fillColor: string, bgColor: string) => ({
      background: `linear-gradient(to right, ${fillColor} ${finalPercent}%, ${bgColor} ${finalPercent}%)`
    });

    switch (status.toLowerCase()) {
      case "published":
        return <span style={getStyle("#a7f3d0", "#ecfdf5")} className="px-2.5 py-1 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200/80">{copy("Published")}</span>;
      case "completed":
        return <span style={getStyle("#a7f3d0", "#ecfdf5")} className="px-2.5 py-1 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200/80">{copy("Completed")}</span>;
      case "pending":
        return <span style={getStyle("#fde68a", "#fffbeb")} className="px-2.5 py-1 text-amber-800 text-xs font-semibold rounded-full border border-amber-200/80">{copy("Pending")}</span>;
      case "draft":
        return <span style={getStyle("#e2e8f0", "#f8fafc")} className="px-2.5 py-1 text-slate-700 text-xs font-semibold rounded-full border border-slate-200">{copy("Draft")}</span>;
      default:
        return <span style={getStyle("#e2e8f0", "#f8fafc")} className="px-2.5 py-1 text-slate-700 text-xs font-semibold rounded-full border border-slate-200">{status}</span>;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "published": return "bg-emerald-500";
      case "completed": return "bg-emerald-500";
      case "pending": return "bg-amber-400";
      case "draft": return "bg-slate-400";
      default: return "bg-slate-200";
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
        <WorkspacePageHeader title={copy("YouTube Strategies")} />
        <div className="flex items-center gap-2 p-4 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">
          <FiAlertCircle className="w-5 h-5 shrink-0" />
          <p>{errorCopy(error, copy)}</p>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-6">
      <WorkspacePageHeader title={copy("YouTube Strategies")} actions={<>
        <IconButton
          title={copy("Refresh")}
          variant="secondary"
          size="md"
          isLoading={isLoading}
          onClick={fetchTemplates}
        />
        <Button
          href="/json-generator"
          variant="primary"
          size="md"
          icon={<FiPlus className="w-4 h-4" />}
          hideTextOnMobile={true}
        >
          {copy("New Video Strategy")}</Button>
      </>} />

      {/* Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-600 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold min-w-[200px]">{copy("Video Topic / Title")}</th>
                <th className="px-6 py-4 font-semibold min-w-[140px]">{copy("Channel")}</th>
                <th className="px-6 py-4 font-semibold min-w-[160px]">{copy("Content")}</th>
                <th className="px-6 py-4 font-semibold min-w-[100px]">{copy("Status")}</th>
                <th className="px-6 py-4 font-semibold min-w-[140px]">{copy("Updated")}</th>
                <th className="px-6 py-4 font-semibold text-right min-w-[80px]">{copy("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {templates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <p className="font-medium text-slate-700">{copy("No YouTube strategies saved yet.")}</p>
                    <p className="text-xs text-slate-400 mt-1">{copy("Generate a YouTube content strategy in the JSON Generator to get started.")}</p>
                  </td>
                </tr>
              ) : (
                templates.map((template) => {
                  const info = extractYouTubeInfo(template.json_data, copy);
                  return (
                    <tr key={template.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4">
                        <Link
                          href={`/json-generator?id=${template.id}`}
                          className="font-medium text-slate-900 hover:text-[#c83a2a] transition-colors"
                        >
                          {info.title}
                        </Link>
                        <div className="text-xs text-slate-400 font-mono mt-1">
                          #{template.id.split("_")[1]?.substring(0, 8) || template.id}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-slate-700 font-medium">
                          {info.channel}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5">
                          <Link
                            href={`/youtube/content?id=${template.id}`}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-[#c83a2a] bg-orange-50 hover:bg-orange-100 rounded-md transition-colors w-max border border-orange-200/80"
                          >
                            {info.contentInfo}
                          </Link>
                          {info.statuses && info.statuses.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 mt-1 max-w-[240px]">
                              {info.statuses.map((status, idx) => (
                                <div
                                  key={idx}
                                  title={copy("Item #{v0}: {v1}", {v0: idx + 1, v1: status})}
                                  className={`h-1.5 flex-1 min-w-[8px] max-w-[24px] rounded-full ${getStatusColor(status)}`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(template.status, info.statuses)}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        {new Date(template.updated_at).toLocaleString(localeTag)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-3">
                          <IconButton
                            icon={<FiTrash2 className="w-4 h-4" />}
                            title={copy("Delete Template")}
                            variant="danger"
                            size="sm"
                            onClick={() => setTemplateToDelete(template.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!templateToDelete}
        title={copy("Delete YouTube Strategy")}
        message={copy("Are you sure you want to delete this YouTube strategy? This action cannot be undone.")}
        confirmText={copy("Delete")}
        isLoading={isDeleting}
        isSuccess={deleteSuccess}
        successMessage="Strategy deleted successfully!"
        onConfirm={confirmDelete}
        onClose={() => {
          setTemplateToDelete(null);
          setDeleteSuccess(false);
        }}
      />
    </div>
  );
}
