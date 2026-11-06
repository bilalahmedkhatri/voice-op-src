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
import { FiTrash2, FiDatabase, FiAlertCircle, FiVideo } from "react-icons/fi";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import FilterTab from "@/components/ui/FilterTab";
import { detectTemplatePlatform, getContentUrl } from "@/lib/platformDetector";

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

const extractTemplateInfo = (jsonData: any, copy: Copy) => {
  if (!jsonData || typeof jsonData !== 'object') {
    return { title: copy("Unknown Template"), channel: copy("Unknown Channel"), contentInfo: copy("No data"), statuses: [] };
  }

  let title = copy("Unknown Topic");
  if (jsonData?.content_strategy?.long_video?.title) {
    title = jsonData.content_strategy.long_video.title;
  } else if (Array.isArray(jsonData?.content_plan) && jsonData.content_plan.length > 0) {
    const firstPlan = jsonData.content_plan[0];
    title = firstPlan.theme || (jsonData.page_name ? copy("{v0} Content Plan", {v0: jsonData.page_name}) : copy("Content Plan"));
  } else if (Array.isArray(jsonData?.captions) && jsonData.captions.length > 0) {
    title = jsonData.title || (jsonData.page_name ? copy("{v0} Captions", {v0: jsonData.page_name}) : copy("{v0} Social Media Captions", {v0: jsonData.captions.length}));
  } else {
    const searchTitle = (obj: any): string | null => {
      if (!obj || typeof obj !== 'object') return null;
      if (typeof obj.title === 'string') return obj.title;
      if (typeof obj.topic === 'string') return obj.topic;
      if (typeof obj.theme === 'string') return obj.theme;
      if (typeof obj.project_name === 'string') return obj.project_name;
      for (const key in obj) {
        if (typeof obj[key] === 'object') {
          const found = searchTitle(obj[key]);
          if (found) return found;
        }
      }
      return null;
    };
    const foundTitle = searchTitle(jsonData);
    if (foundTitle) title = foundTitle;
  }

  let channel = copy("Unknown Channel");
  if (jsonData?.page_name && typeof jsonData.page_name === 'string') {
    channel = jsonData.page_name;
  } else if (jsonData?.channel_info?.channel_name) {
    channel = jsonData.channel_info.channel_name;
  } else if (typeof jsonData?.channel === 'string') {
    channel = jsonData.channel;
  }

  let contentParts = [];
  let statuses: string[] = [];

  if (jsonData?.content_strategy?.shorts && Array.isArray(jsonData.content_strategy.shorts)) {
    contentParts.push(copy("{v0} Shorts", {v0: jsonData.content_strategy.shorts.length}));
    jsonData.content_strategy.shorts.forEach((short: any) => {
      statuses.push(short.status || "pending");
    });
  }
  if (jsonData?.content_strategy?.long_video) {
    contentParts.push(copy("1 Long Video"));
    statuses.push(jsonData.content_strategy.long_video.status || "pending");
  }

  if (Array.isArray(jsonData?.content_plan) && jsonData.content_plan.length > 0) {
    let postCount = 0;
    jsonData.content_plan.forEach((day: any) => {
      if (Array.isArray(day.posts)) {
        day.posts.forEach((post: any) => {
          postCount++;
          statuses.push(post.status || "pending");
        });
      }
    });
    contentParts.push(copy("{v0} Posts", {v0: postCount}));
  } else if (Array.isArray(jsonData?.posts) && jsonData.posts.length > 0) {
    jsonData.posts.forEach((post: any) => {
      statuses.push(post.status || "pending");
    });
    contentParts.push(copy("{v0} Posts", {v0: jsonData.posts.length}));
  } else if (Array.isArray(jsonData?.captions) && jsonData.captions.length > 0) {
    jsonData.captions.forEach((cap: any) => {
      statuses.push(cap.status || "pending");
    });
    contentParts.push(copy("{v0} Captions", {v0: jsonData.captions.length}));
  }

  if (contentParts.length === 0) {
    const keys = Object.keys(jsonData);
    if (keys.length > 0) {
      contentParts.push(copy("{v0} Sections", {v0: keys.length}));
    } else {
      contentParts.push(copy("Empty"));
    }
  }

  return {
    title: title.length > 55 ? title.substring(0, 55) + "..." : title,
    channel,
    contentInfo: contentParts.join(", "),
    statuses
  };
};

export default function TemplatesDashboard() {
  const copy = useCopy();
  const language = useLocale();
  const localeTag = languageTags[language as Locale];


  const [templates, setTemplates] = useState<Template[]>([]);
  const [platformFilter, setPlatformFilter] = useState<"all" | "youtube" | "facebook">("all");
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
      setTemplates(data.templates || []);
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

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "published":
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200/80">{copy("Published")}</span>;
      case "completed":
        return <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-200/80">{copy("Completed")}</span>;
      case "pending":
        return <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-xs font-semibold rounded-full border border-amber-200/80">{copy("Pending")}</span>;
      case "draft":
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-full border border-slate-200">{copy("Draft")}</span>;
      case "closed":
        return <span className="px-2.5 py-1 bg-rose-50 text-rose-700 text-xs font-semibold rounded-full border border-rose-200/80">{copy("Closed")}</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-full border border-slate-200">{status}</span>;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "published": return "bg-emerald-500";
      case "completed": return "bg-emerald-500";
      case "pending": return "bg-amber-400";
      case "draft": return "bg-slate-400";
      case "closed": return "bg-rose-500";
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
        <WorkspacePageHeader title={copy("Saved Templates")} />
        <div className="flex items-center gap-2 p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
          <FiAlertCircle className="w-5 h-5" />
          <p>{errorCopy(error, copy)}</p>
        </div>
      </>
    );
  }

  const ytCount = templates.filter((t) => detectTemplatePlatform(t.json_data) === "youtube").length;
  const fbCount = templates.filter((t) => detectTemplatePlatform(t.json_data) === "facebook").length;

  const filteredTemplates = templates.filter((t) => {
    if (platformFilter === "youtube") return detectTemplatePlatform(t.json_data) === "youtube";
    if (platformFilter === "facebook") return detectTemplatePlatform(t.json_data) === "facebook";
    return true;
  });

  return (
    <div className="space-y-6">
      <WorkspacePageHeader title={copy("Saved Templates")} />
      {/* Platform Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <FilterTab
          label={copy("All Templates")}
          count={templates.length}
          isActive={platformFilter === "all"}
          onClick={() => setPlatformFilter("all")}
        />
        <FilterTab
          label={copy("YouTube Strategies")}
          count={ytCount}
          isActive={platformFilter === "youtube"}
          onClick={() => setPlatformFilter("youtube")}
          icon={<span className="w-2 h-2 rounded-full bg-red-500"></span>}
        />
        <FilterTab
          label={copy("Facebook Plans")}
          count={fbCount}
          isActive={platformFilter === "facebook"}
          onClick={() => setPlatformFilter("facebook")}
          icon={<span className="w-2 h-2 rounded-full bg-[#1877F2]"></span>}
        />
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-600 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="pr-6 pl-2 sm:px-6 py-4 font-semibold min-w-[200px] w-1/3 sm:w-auto">{copy("Topic / Title")}</th>
                <th className="px-6 py-4 font-semibold min-w-[120px]">{copy("Platform")}</th>
                <th className="px-6 py-4 font-semibold min-w-[140px]">{copy("Channel / Page")}</th>
                <th className="px-6 py-4 font-semibold min-w-[160px]">{copy("Content")}</th>
                <th className="px-6 py-4 font-semibold min-w-[100px]">{copy("Status")}</th>
                <th className="px-6 py-4 font-semibold min-w-[140px]">{copy("Updated")}</th>
                <th className="px-6 py-4 font-semibold text-right min-w-[80px]">{copy("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredTemplates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    {copy("No templates found for this filter.")}</td>
                </tr>
              ) : (
                filteredTemplates.map((template) => {
                  const info = extractTemplateInfo(template.json_data, copy);
                  const platform = detectTemplatePlatform(template.json_data);
                  const contentUrl = getContentUrl(template.id, template.json_data);

                  return (
                    <tr
                      key={template.id}
                      className="hover:bg-slate-50 transition-colors group"
                    >
                      <td className="pr-6 pl-2 sm:px-6 py-4">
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
                        {platform === "youtube" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-orange-50 text-[#c83a2a] border border-orange-200/80">
                            {copy("YouTube")}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {copy("Facebook")}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-slate-700 font-medium">
                          {info.channel}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5">
                          <Link
                            href={contentUrl}
                            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold rounded-md transition-colors w-max border text-[#c83a2a] bg-orange-50 hover:bg-orange-100 border-orange-200/80"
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
                        {getStatusBadge(template.status)}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        <div className="flex items-center gap-1.5">
                          {new Date(template.updated_at).toLocaleString(localeTag)}
                        </div>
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
        onClose={() => {
          setTemplateToDelete(null);
          setDeleteSuccess(false);
        }}
        onConfirm={confirmDelete}
        title={copy("Delete Template")}
        message={copy("Are you sure you want to delete this template? This action cannot be undone.")}
        isLoading={isDeleting}
        isSuccess={deleteSuccess}
        successMessage="Template deleted successfully!"
      />
    </div>
  );
}
