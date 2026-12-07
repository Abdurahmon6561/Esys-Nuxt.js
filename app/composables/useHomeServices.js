// Homepage services list, shared by HomeServices (the cards) and HomeAbout
// (the "N service lines" fact). One key and one handler, so Nuxt runs a
// single request and both sections render the same count during SSR.
export const useHomeServices = () => {
  const { servicesApi } = useApiService();
  const { locale } = useI18n();

  // getServices() → { data: [{ title, alias, short_text, image }] }.
  return useAsyncData("home-services", () => servicesApi.getServices(), {
    watch: [locale],
  });
};
