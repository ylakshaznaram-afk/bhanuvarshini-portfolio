/**
 * The first screen when a portfolio has a 3D control center: the scene, full
 * screen, with the way into the portfolio on it.
 *
 * The scene is the static page in public/control-center, framed here so its
 * three.js never touches this page's bundle. The frame reads her name, role
 * and CV link from the URL, so they follow the record; its buttons scroll this
 * page. Everything the scene shows is also in the sections below it.
 */
export function ControlCenterHero({ src, name }: { src: string; name: string }) {
  return (
    <section
      id="control-center"
      aria-label={`${name}'s six systems in 3D`}
      className="relative h-[100svh] min-h-[540px] overflow-hidden bg-[#03060c]"
    >
      <iframe
        src={src}
        title={`Interactive 3D view of ${name}'s six AI/ML systems`}
        className="absolute inset-0 h-full w-full border-0"
        allow="fullscreen"
      />
    </section>
  );
}
