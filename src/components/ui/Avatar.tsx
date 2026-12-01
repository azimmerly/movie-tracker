import Image from "next/image";
import { twMerge } from "tailwind-merge";

const GITHUB_AVATAR_HOST = "avatars.githubusercontent.com";

const getAvatarSrc = (image: string) => {
  try {
    const url = new URL(image);
    if (url.hostname === GITHUB_AVATAR_HOST) {
      url.searchParams.set("s", "120");
    }

    return url.toString();
  } catch {
    return image;
  }
};

type AvatarProps = {
  image?: string | null;
  className?: string;
};

export const Avatar = ({ image, className }: AvatarProps) => {
  const wrapperClassName = twMerge(
    "inline-block shrink-0 overflow-hidden rounded-full shadow-xs",
    className,
  );

  if (image) {
    return (
      <span className={wrapperClassName}>
        <Image
          src={getAvatarSrc(image)}
          alt=""
          width={60}
          height={60}
          unoptimized
          draggable={false}
          className="size-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={twMerge(
        wrapperClassName,
        "inline-flex items-center justify-center bg-mist-200 dark:bg-mist-700",
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-full fill-mist-400 dark:fill-mist-500"
      >
        <circle cx="12" cy="9" r="4.5" />
        <ellipse cx="12" cy="23.5" rx="9.5" ry="8.5" />
      </svg>
    </span>
  );
};
