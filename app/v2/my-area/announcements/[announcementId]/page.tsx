import V2Shell from "../../../../../components/v2/layout/V2Shell";
import AnnouncementEditor from "../../../../../src/features/profile-announcements/components/AnnouncementEditor";
export default async function AnnouncementEditPage({params}: {params: Promise<{announcementId: string}>}) {
  const {announcementId} = await params;
  return <V2Shell><AnnouncementEditor announcementId={announcementId} /></V2Shell>;
}
