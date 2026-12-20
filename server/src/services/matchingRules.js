// Pure ranking (no database): more topics in common first, then higher rating.
// Mentors with nothing in common are left out.
export function rankMentorsByOverlap(mentors, topicIds) {
  const wanted = new Set(topicIds);
  return mentors
    .map((mentor) => {
      const matchedTopicIds = mentor.topicIds.filter((id) => wanted.has(id));
      return { ...mentor, matchedTopicIds, overlap: matchedTopicIds.length };
    })
    .filter((m) => m.overlap > 0)
    .sort(
      (a, b) =>
        b.overlap - a.overlap ||
        (b.averageRating ?? -1) - (a.averageRating ?? -1) ||
        b.ratingsCount - a.ratingsCount
    );
}
