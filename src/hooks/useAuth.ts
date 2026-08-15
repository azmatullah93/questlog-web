import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, setToken } from "../lib/api";
import { queryClient } from "../lib/queryClient";

export function useLogin() {
  const nav = useNavigate();
  return useMutation({
    mutationFn: (b: { email: string; password: string }) => api.auth.login(b),
    onSuccess: (d) => { setToken(d.accessToken); nav("/", { replace: true }); },
  });
}
export function useRegister() {
  const nav = useNavigate();
  return useMutation({
    mutationFn: (b: { email: string; password: string; displayName: string }) => api.auth.register(b),
    onSuccess: (d) => { setToken(d.accessToken); nav("/", { replace: true }); },
  });
}
export function useLogout() {
  const nav = useNavigate();
  return useMutation({
    mutationFn: () => api.auth.logout(),
    onSuccess: () => { setToken(null); nav("/login", { replace: true }); },
  });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (b: { displayName?: string; characterClass?: string; timezone?: string }) => api.user.updateProfile(b),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["schedule"] });
    },
  });
}

export function useDeleteAccount() {
  const nav = useNavigate();
  return useMutation({
    mutationFn: (confirmation: string) => api.user.deleteAccount(confirmation),
    onSuccess: () => { setToken(null); nav("/login", { replace: true }); },
  });
}
