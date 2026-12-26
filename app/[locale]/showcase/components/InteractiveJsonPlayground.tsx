'use client';

import {useCopy, copyData} from '@/i18n/copy';

import React, { useState } from 'react';
import {
  FiFileText,
  FiCopy,
  FiCheck,
  FiPlay,
  FiCalendar,
  FiLayers,
  FiArrowRight,
} from 'react-icons/fi';
import {Link} from '@/i18n/navigation';

import { PRESETS, type CampaignPreset } from './campaignPresets';

export default function InteractiveJsonPlayground() {
  const copy = useCopy();
  const localized_PRESETS = copyData(PRESETS, copy);

  const [selectedPreset, setSelectedPreset] = useState<CampaignPreset>(localized_PRESETS[0]);
  const [copied, setCopied] = useState(false);
  const [activeDay, setActiveDay] = useState(0);
  const [activeYoutubeIndex, setActiveYoutubeIndex] = useState(0);
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(selectedPreset.json, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleCopyText = (text: string, id: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedScriptId(id);
    setTimeout(() => setCopiedScriptId(null), 2000);
  };

  const handleSelectPreset = (p: CampaignPreset) => {
    setSelectedPreset(p);
    setActiveDay(0);
    setActiveYoutubeIndex(0);
  };

  // Normalize YouTube items (can contain 1 or multiple long videos, and multiple shorts)
  const longVideos = Array.isArray(selectedPreset.json.content_strategy?.long_videos)
    ? selectedPreset.json.content_strategy.long_videos
    : selectedPreset.json.content_strategy?.long_video
      ? [selectedPreset.json.content_strategy.long_video]
      : [];

  const shortsList = Array.isArray(selectedPreset.json.content_strategy?.shorts)
    ? selectedPreset.json.content_strategy.shorts
    : [];

  const allYoutubeItems = [
    ...longVideos.map((lv: any, i: number) => ({
      ...lv,
      itemType: 'long',
      displayLabel: longVideos.length > 1 ? `Long Video #${i + 1}` : 'Full Documentary',
      badge: copy("16:9 Long-Form"),
    })),
    ...shortsList.map((sh: any, i: number) => ({
      ...sh,
      itemType: 'short',
      displayLabel: `Short #${i + 1}`,
      badge: copy("9:16 Vertical Short"),
    })),
  ];

  const currentYoutubeItem = allYoutubeItems[activeYoutubeIndex] || allYoutubeItems[0];

  return (
    <section id="json-engine" className="py-12 sm:py-16 lg:py-20 bg-slate-50/60 border-t border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading without pill badges */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
            {copy("Prompt Any AI. Paste JSON. Get Instant Campaigns.")}</h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            {copy("GenZee parses structured campaign plans from Claude, ChatGPT, or DeepSeek and turns them into interactive calendars, scripts, and 1-click voiceovers.")}</p>
        </div>

        {/* Preset Selector */}
        <div className="flex items-center justify-center gap-2 mb-8 flex-wrap">
          {localized_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSelectPreset(p)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${selectedPreset.id === p.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80 shadow-2xs'
                }`}
            >
              <span>{p.name}</span>
              <span className="ml-2 text-[10px] font-normal opacity-70">({p.platform})</span>
            </button>
          ))}
        </div>

        {/* Split Code & Visual Card (Single clean boundary, no box-in-box nesting) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Raw JSON View */}
          <div className="lg:col-span-6 bg-slate-900 rounded-2xl p-5 sm:p-6 text-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs text-slate-400">
              <div className="flex items-center gap-2 font-mono">
                <FiFileText className="text-[#ff7d6e]" />
                <span>{copy("campaign_strategy.json")}</span>
              </div>
              <button
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {copied ? <FiCheck className="text-emerald-400" /> : <FiCopy />}
                <span>{copied ? copy("Copied") : copy("Copy JSON")}</span>
              </button>
            </div>

            <pre className="py-4 text-xs font-mono text-emerald-400 overflow-x-auto max-h-[380px] scrollbar-thin scrollbar-thumb-slate-700 leading-relaxed">
              {JSON.stringify(selectedPreset.json, null, 2)}
            </pre>

            <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>{copy("Standard schema supported")}</span>
              <span className="text-[#ff9b8f]">{copy("Paste directly in Studio")}</span>
            </div>
          </div>

          {/* Right: Interactive Parsed Plan Visualizer */}
          <div className="lg:col-span-6 bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedPreset.json.theme || selectedPreset.json.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {copy("Target: ")}{selectedPreset.json.page_name || selectedPreset.json.channel || copy("All Platforms")}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedPreset.json.content_plan ? (
                    <>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/60">
                        {copy("7-Day Multi-Reels Plan")}</span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700">
                        {copy("Ready to Synthesize")}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-orange-50 text-[#c83a2a] border border-[#ff9b8f]/40 font-mono">
                        {longVideos.length} {copy(" Long-Form • ")}{shortsList.length} {copy(" Shorts")}</span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700">
                        {copy("Multi-Format Ready")}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Dynamic Items: 1. Reels Plan */}
              {selectedPreset.json.content_plan ? (
                <div className="py-4 space-y-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {selectedPreset.json.content_plan.map((item: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveDay(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${activeDay === idx
                          ? 'bg-[#ff7d6e] text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                      >
                        {copy("Day ")}{item.day}
                      </button>
                    ))}
                  </div>

                  {/* Active Day Card */}
                  <div className="p-4 bg-slate-50/80 rounded-xl space-y-2.5 text-xs text-slate-700 max-h-[380px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          {copy("Day ")}{selectedPreset.json.content_plan[activeDay].day}: {selectedPreset.json.content_plan[activeDay].theme}
                        </span>
                        <span className="text-slate-500 italic mt-0.5 block">
                          &quot;{selectedPreset.json.content_plan[activeDay].posts[0].hook}&quot;
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/60 shrink-0">
                        {copy("Post #")}{selectedPreset.json.content_plan[activeDay].day}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-800 block">{copy("Voiceover Script:")}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              selectedPreset.json.content_plan[activeDay].posts[0].script,
                              `reel-${activeDay}-script`
                            )
                          }
                          className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          {copiedScriptId === ("reel-" + (activeDay) + "-script") ? (
                            <FiCheck className="text-emerald-500" />
                          ) : (
                            <FiCopy className="text-xs" />
                          )}
                          <span>
                            {copiedScriptId === ("reel-" + (activeDay) + "-script") ? copy("Copied") : copy("Copy Script")}
                          </span>
                        </button>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-mono bg-white p-2.5 rounded-lg border border-slate-200/70 text-xs">
                        {selectedPreset.json.content_plan[activeDay].posts[0].script}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60">
                      <span className="font-semibold text-slate-800 block mb-1">{copy("Social Caption:")}</span>
                      <p className="text-slate-500 line-clamp-2">
                        {selectedPreset.json.content_plan[activeDay].posts[0].caption}
                      </p>
                    </div>

                    {selectedPreset.json.content_plan[activeDay].posts[0].tags && (
                      <div className="pt-2 border-t border-slate-200/60">
                        <span className="font-semibold text-slate-800 block mb-1.5">{copy("Hashtags & Tags:")}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedPreset.json.content_plan[activeDay].posts[0].tags.map((tag: string, tIdx: number) => (
                            <span
                              key={tIdx}
                              className="px-2 py-0.5 rounded-full bg-orange-50 text-[#c83a2a] text-[11px] font-mono font-medium border border-[#ff9b8f]/40 leading-tight"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Dynamic Items: 2. YouTube Strategy (Long-Form & Multi-Shorts) */
                <div className="py-4 space-y-3">
                  {/* Item Selector Tabs */}
                  {allYoutubeItems.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {allYoutubeItems.map((item: any, idx: number) => {
                        const isActive = activeYoutubeIndex === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveYoutubeIndex(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${isActive
                              ? item.itemType === 'long'
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'bg-[#ff7d6e] text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                          >
                            <span>{item.displayLabel}</span>
                            {item.duration && (
                              <span className="opacity-75 text-[10px] font-mono">({item.duration})</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Active YouTube Item Card */}
                  {currentYoutubeItem ? (
                    <div className="p-4 bg-slate-50/80 rounded-xl space-y-2.5 text-xs text-slate-700 max-h-[380px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
                      {/* Top Row: Format & Status Badges */}
                      <div className="flex items-start justify-between gap-2 flex-wrap sm:flex-nowrap">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${currentYoutubeItem.itemType === 'long'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                                : 'bg-orange-50 text-[#c83a2a] border border-[#ff9b8f]/40 font-mono'
                                }`}
                            >
                              {currentYoutubeItem.badge}
                            </span>
                            {currentYoutubeItem.duration && (
                              <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/60">
                                ⏱️ {currentYoutubeItem.duration}
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm pt-1 leading-snug">
                            {currentYoutubeItem.title}
                          </h3>
                          {currentYoutubeItem.hook && (
                            <p className="text-slate-500 italic text-xs mt-0.5">
                              &quot;{currentYoutubeItem.hook}&quot;
                            </p>
                          )}
                        </div>

                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60 shrink-0 flex items-center gap-1">
                          <FiCheck className="text-xs" /> {copy(" Ready to Record")}</span>
                      </div>

                      {/* Description */}
                      {currentYoutubeItem.description && (
                        <div className="pt-2 border-t border-slate-200/60">
                          <span className="font-semibold text-slate-800 block mb-1">
                            {copy("Concept & Overview:")}</span>
                          <p className="text-slate-600 leading-relaxed font-sans">
                            {currentYoutubeItem.description}
                          </p>
                        </div>
                      )}

                      {/* Voiceover Script with 1-click Copy */}
                      {(currentYoutubeItem.script || currentYoutubeItem.script_intro) && (
                        <div className="pt-2 border-t border-slate-200/60">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-slate-800 block">{copy("Voiceover Script:")}</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  currentYoutubeItem.script || currentYoutubeItem.script_intro,
                                  `yt-${activeYoutubeIndex}-script`
                                )
                              }
                              className="text-[11px] font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              {copiedScriptId === ("yt-" + (activeYoutubeIndex) + "-script") ? (
                                <FiCheck className="text-emerald-500" />
                              ) : (
                                <FiCopy className="text-xs" />
                              )}
                              <span>
                                {copiedScriptId === ("yt-" + (activeYoutubeIndex) + "-script") ? copy("Copied") : copy("Copy Script")}
                              </span>
                            </button>
                          </div>
                          <p className="text-slate-700 leading-relaxed font-mono bg-white p-3 rounded-xl border border-slate-200/70 text-xs">
                            {currentYoutubeItem.script || currentYoutubeItem.script_intro}
                          </p>
                        </div>
                      )}

                      {/* Hashtags & Keywords */}
                      {currentYoutubeItem.tags && currentYoutubeItem.tags.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/60">
                          <span className="font-semibold text-slate-800 block mb-1.5">
                            {copy("Hashtags & Keywords:")}</span>
                          <div className="flex flex-wrap gap-1.5">
                            {currentYoutubeItem.tags.map((tag: string, tIdx: number) => (
                              <span
                                key={tIdx}
                                className="px-2 py-0.5 rounded-full bg-orange-50 text-[#c83a2a] text-[11px] font-mono font-medium border border-[#ff9b8f]/40 leading-tight"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 1-Click Bridge CTA inside item */}
                      <div className="pt-2.5 flex items-center justify-between border-t border-slate-200/60 flex-wrap gap-2">
                        <span className="text-[11px] text-slate-500">
                          {currentYoutubeItem.itemType === 'long'
                            ? copy("16:9 Master Audio Track")
                            : copy("9:16 Shorts Voiceover Track")}
                        </span>
                        <Link
                          href="/admin"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
                        >
                          <span>{copy("Synthesize in Voice Studio")}</span>
                          <FiArrowRight className="text-xs" />
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Bottom Action */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-400">
                {selectedPreset.id === 'reels-7day'
                  ? copy("Schedule 1 to 10 posts daily • 1-click bridge to Voice Studio")
                  : copy("Structured long-form & multi-shorts strategy • 1-click bridge to Voice Studio")}
              </span>
              <Link
                href="/json-generator"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c83a2a] hover:underline"
              >
                <span>{copy("Launch JSON Generator")}</span>
                <FiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
