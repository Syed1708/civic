import type {
  AttemptResultPayload,
  DashboardPayload,
  ExamCatalogPayload,
  ExamPrepPayload,
  MePayload,
  MobileConfig,
  ModuleDetailPayload,
  ModulesPayload,
  PracticePayload,
  ProgressPayload,
  ReviewPayload,
  TheoryCatalogPayload,
  TheoryPayload,
} from "@civic/core";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api";

export const mobileConfigQueryKey = ["mobile-config"] as const;

export const queryKeys = {
  config: mobileConfigQueryKey,
  me: ["mobile", "me"] as const,
  dashboard: ["mobile", "dashboard"] as const,
  progress: ["mobile", "progress"] as const,
  modules: ["mobile", "modules"] as const,
  module: (code: string) => ["mobile", "modules", code] as const,
  theoryCatalog: ["mobile", "theory"] as const,
  theory: (submoduleCode: string) => ["mobile", "theory", submoduleCode] as const,
  practice: (code: string, submodule?: string | null) =>
    ["mobile", "practice", code, submodule ?? ""] as const,
  review: ["mobile", "review"] as const,
  examCatalog: ["mobile", "exam"] as const,
  examPrepPrefix: ["mobile", "exam-prep"] as const,
  examPrep: (mockTestId: string) => ["mobile", "exam-prep", mockTestId] as const,
  examResult: (attemptId: string) => ["mobile", "exam-result", attemptId] as const,
};

export function useMobileConfig() {
  return useQuery({
    queryKey: mobileConfigQueryKey,
    queryFn: () => apiFetch<MobileConfig>("/api/mobile/config"),
    staleTime: 60_000,
  });
}

export const mobileQueryPrefix = ["mobile"] as const;

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiFetch<MePayload>("/api/mobile/me"),
  });
}

export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiFetch<DashboardPayload>("/api/mobile/dashboard"),
  });
}

export function useProgress() {
  return useQuery({
    queryKey: queryKeys.progress,
    queryFn: () => apiFetch<ProgressPayload>("/api/mobile/progress"),
  });
}

export function useModules() {
  return useQuery({
    queryKey: queryKeys.modules,
    queryFn: () => apiFetch<ModulesPayload>("/api/mobile/modules"),
  });
}

export function useModule(code: string) {
  return useQuery({
    queryKey: queryKeys.module(code),
    queryFn: () => apiFetch<ModuleDetailPayload>(`/api/mobile/modules/${encodeURIComponent(code)}`),
    enabled: Boolean(code),
  });
}

export function useTheoryCatalog() {
  return useQuery({
    queryKey: queryKeys.theoryCatalog,
    queryFn: () => apiFetch<TheoryCatalogPayload>("/api/mobile/theory"),
  });
}

export function useTheory(submoduleCode: string) {
  return useQuery({
    queryKey: queryKeys.theory(submoduleCode),
    queryFn: () =>
      apiFetch<TheoryPayload>(`/api/mobile/theory/${encodeURIComponent(submoduleCode)}`),
    enabled: Boolean(submoduleCode),
  });
}

export function usePractice(code: string, submodule?: string | null) {
  return useQuery({
    queryKey: queryKeys.practice(code, submodule),
    queryFn: () => {
      const suffix = submodule ? `?submodule=${encodeURIComponent(submodule)}` : "";
      return apiFetch<PracticePayload>(
        `/api/mobile/practice/${encodeURIComponent(code)}${suffix}`,
      );
    },
    enabled: Boolean(code),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useReview() {
  return useQuery({
    queryKey: queryKeys.review,
    queryFn: () => apiFetch<ReviewPayload>("/api/mobile/review"),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useExamCatalog() {
  return useQuery({
    queryKey: queryKeys.examCatalog,
    queryFn: () => apiFetch<ExamCatalogPayload>("/api/mobile/exam"),
  });
}

export function useExamPrep(mockTestId: string) {
  return useQuery({
    queryKey: queryKeys.examPrep(mockTestId),
    queryFn: () => apiFetch<ExamPrepPayload>(`/api/mobile/exam/${encodeURIComponent(mockTestId)}`),
    enabled: Boolean(mockTestId),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useExamResult(attemptId: string) {
  return useQuery({
    queryKey: queryKeys.examResult(attemptId),
    queryFn: () =>
      apiFetch<AttemptResultPayload>(`/api/mobile/exam/results/${encodeURIComponent(attemptId)}`),
    enabled: Boolean(attemptId),
  });
}
