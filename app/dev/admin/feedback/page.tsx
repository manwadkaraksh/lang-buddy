import { FeedbackView } from "@/components/admin/FeedbackView";
import { FIXTURE_NOW, fixtureFeedback } from "@/lib/admin/fixtures";

export default function DevAdminFeedback() {
  const items = fixtureFeedback();
  return (
    <FeedbackView
      items={items}
      counts={{ new: 3, seen: 1, done: 1, all: 5 }}
      status="new"
      now={FIXTURE_NOW}
      recent={items}
      basePath="/dev/admin/feedback"
      learnerPath="/dev/admin/learners"
    />
  );
}
