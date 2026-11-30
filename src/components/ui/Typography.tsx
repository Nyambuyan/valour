import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type HeadingTag = "h1" | "h2" | "h3" | "h4";
type TextTag = "p" | "span" | "div";
type TextTone = "primary" | "secondary" | "muted";

export interface DisplayHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingTag;
  size?: "lg" | "xl" | "2xl";
  children: ReactNode;
}

const DISPLAY_SIZE_MAP: Record<NonNullable<DisplayHeadingProps["size"]>, string> = {
  lg: "text-3xl sm:text-4xl lg:text-5xl leading-[1.04] tracking-[-0.03em]",
  xl: "text-4xl sm:text-5xl lg:text-6xl leading-[1.0] tracking-[-0.035em]",
  "2xl": "text-5xl sm:text-6xl lg:text-7xl leading-[0.96] tracking-[-0.04em]",
};

export function DisplayHeading({
  as: Tag = "h1",
  size = "xl",
  className,
  children,
  ...props
}: DisplayHeadingProps) {
  return (
    <Tag
      className={cn(
        "font-medium text-[var(--text-primary)]",
        DISPLAY_SIZE_MAP[size],
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface SectionHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingTag;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const SECTION_SIZE_MAP: Record<NonNullable<SectionHeadingProps["size"]>, string> = {
  sm: "text-base sm:text-lg tracking-[-0.01em]",
  md: "text-xl sm:text-2xl tracking-[-0.02em]",
  lg: "text-2xl sm:text-3xl tracking-[-0.025em]",
};

export function SectionHeading({
  as: Tag = "h2",
  size = "md",
  className,
  children,
  ...props
}: SectionHeadingProps) {
  return (
    <Tag
      className={cn(
        "font-medium text-[var(--text-primary)]",
        SECTION_SIZE_MAP[size],
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface EyebrowProps extends HTMLAttributes<HTMLParagraphElement> {
  as?: TextTag;
  tone?: TextTone;
  children: ReactNode;
}

const TONE_MAP: Record<TextTone, string> = {
  primary: "text-[var(--text-primary)]",
  secondary: "text-[var(--text-secondary)]",
  muted: "text-[var(--text-muted)]",
};

export function Eyebrow({
  as: Tag = "p",
  tone = "muted",
  className,
  children,
  ...props
}: EyebrowProps) {
  return (
    <Tag
      className={cn(
        "font-mono text-[11px] font-medium tracking-[0.2em] uppercase",
        TONE_MAP[tone],
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface BodyTextProps extends HTMLAttributes<HTMLParagraphElement> {
  as?: TextTag;
  size?: "sm" | "md" | "lg";
  tone?: TextTone;
  children: ReactNode;
}

const BODY_SIZE_MAP: Record<NonNullable<BodyTextProps["size"]>, string> = {
  sm: "text-xs leading-relaxed",
  md: "text-sm leading-relaxed",
  lg: "text-base leading-relaxed",
};

export function BodyText({
  as: Tag = "p",
  size = "md",
  tone = "secondary",
  className,
  children,
  ...props
}: BodyTextProps) {
  return (
    <Tag
      className={cn(BODY_SIZE_MAP[size], TONE_MAP[tone], className)}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface MonoMetaProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: TextTone;
  children: ReactNode;
}

export function MonoMeta({
  tone = "muted",
  className,
  children,
  ...props
}: MonoMetaProps) {
  return (
    <span
      className={cn(
        "font-mono text-xs tracking-[0.06em] uppercase",
        TONE_MAP[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
