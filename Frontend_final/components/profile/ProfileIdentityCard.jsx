import AvatarEditor from "@/components/profile/AvatarEditor";

/** Navy identity banner: avatar (with change photo), name, ARID number, programme · semester. */
export default function ProfileIdentityCard({ profile }) {
  const programLine = [profile.program, profile.semester ? `Semester ${profile.semester}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="flex items-center gap-4 lg:gap-6 rounded-[18px] bg-[#24287A] px-4 py-4 lg:px-7 lg:py-6 text-white shadow-[0_14px_30px_-18px_rgba(36,40,122,0.8)] motion-safe:animate-fadeUp">
      <AvatarEditor
        name={profile.fullName}
        src={profile.avatarUrl}
        tone="dark"
        className="w-[66px] h-[66px] lg:w-[84px] lg:h-[84px] text-[22px] lg:text-[28px] !bg-white"
      />
      <div className="min-w-0">
        <p className="text-[19px] lg:text-[24px] font-bold tracking-tight truncate">{profile.fullName}</p>
        <p className="mt-0.5 text-[11px] lg:text-[13px] text-[#CAD0EE]">{profile.aridNumber}</p>
        {programLine && <p className="mt-0.5 text-[11px] lg:text-[13px] text-[#CAD0EE]">{programLine}</p>}
      </div>
    </section>
  );
}
