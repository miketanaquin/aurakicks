import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AuthForm } from "@/features/auth-form"
import { hasSupabase } from "@/lib/supabase"
const titles={login:"Welcome back.",register:"Join AuraKicks.",forgot:"Reset your password.",reset:"Set a new password."}
export const metadata={title:"AuraKicks Account",robots:{index:false}}
export default async function AuthPage({params,searchParams}:{params:Promise<{mode:string}>;searchParams:Promise<{link?:string}>}){
  const key=(await params).mode
  if(!Object.hasOwn(titles,key))notFound()
  const mode=key as keyof typeof titles
  return <section className="shell section auth-grid">
    <div><p className="eyebrow marker">AURAKICKS ACCOUNT</p><h1 className="page-title">{titles[mode]}</h1>
      {(await searchParams).link==="invalid"&&<p className="form-error" role="alert">That account link expired or was already used. Request a new link.</p>}
      {hasSupabase()?<AuthForm mode={mode}/>:<div className="form-grid"><p>Accounts are available when Supabase is configured. You can still shop and place a guest demo order locally.</p><Link className="button dark" href="/shop">Continue shopping</Link></div>}
    </div><div className="auth-photo"><Image src="/assets/editorial/auth.webp" fill sizes="(max-width:690px) 90vw,45vw" alt="Streetwear portrait beside a concrete railing"/></div>
  </section>
}
