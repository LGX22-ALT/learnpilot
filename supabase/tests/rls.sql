begin;
select plan(11);

select has_table('public', 'learning_plans', 'learning_plans exists');
select has_table('public', 'plan_revisions', 'plan_revisions exists');
select has_table('public', 'task_progress', 'task_progress exists');
select has_function('public', 'consume_generation_quota', array['integer', 'integer'], 'quota RPC exists');
select has_table('public', 'schedule_blocks', 'schedule_blocks exists');
select has_table('public', 'study_sessions', 'study_sessions exists');
select has_table('public', 'task_notes', 'task_notes exists');
select has_table('public', 'weekly_reviews', 'weekly_reviews exists');
select has_table('public', 'plan_adjustment_drafts', 'plan_adjustment_drafts exists');
select has_function('public', 'create_learning_plan_with_schedule', array['jsonb', 'jsonb', 'jsonb'], 'scheduled plan RPC exists');
select has_function('public', 'confirm_plan_adjustment', array['uuid'], 'adjustment confirmation RPC exists');

select * from finish();
rollback;
