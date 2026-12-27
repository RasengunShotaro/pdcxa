import BaseLinkify from "linkify-react";

const linkifyOptions = {
  className:
    "relative z-[1] rounded-sm text-brand-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
};

export const Linkify = (props: React.ComponentProps<typeof BaseLinkify>) => {
  return <BaseLinkify options={linkifyOptions} {...props} />;
};
