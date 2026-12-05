export const scrollEditorIntoView = (testId: string) => {
  setTimeout(() => {
    document
      .querySelector(`[data-testid="${testId}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 0);
};
