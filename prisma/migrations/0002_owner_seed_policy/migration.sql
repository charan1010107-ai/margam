-- Allow migration/content owner role to manage preview_questions under FORCE ROW LEVEL SECURITY
CREATE POLICY preview_questions_owner_all ON "preview_questions"
  FOR ALL
  TO margam_owner
  USING (true)
  WITH CHECK (true);
