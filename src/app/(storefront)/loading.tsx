import Image from "next/image";
export default function Loading() {
  return (
    <div className="shell section" aria-busy="true">
      <Image
        src="/assets/branding/aurakicks-loading.svg"
        width={52}
        height={25}
        alt=""
      />
      <div className="skeleton" style={{ height: 100 }} />
      <div className="product-grid">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
      <p className="sr-only" role="status">
        Loading AuraKicks
      </p>
    </div>
  );
}
