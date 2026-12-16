DROP POLICY IF EXISTS "Lost found posts are viewable by everyone" ON public.lost_found_posts;
CREATE POLICY "Signed-in students can view Lost & Found posts" ON public.lost_found_posts
FOR SELECT TO public
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND ((SELECT auth.jwt()) ->> 'is_anonymous') IS DISTINCT FROM 'true'
);

DROP POLICY IF EXISTS "campus posts readable by students" ON public.campus_posts;
CREATE POLICY "Signed-in students can view campus posts" ON public.campus_posts
FOR SELECT TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND ((SELECT auth.jwt()) ->> 'is_anonymous') IS DISTINCT FROM 'true'
);