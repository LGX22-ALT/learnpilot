begin;
select plan(4);

select has_table('public', 'learning_plans', 'learning_plans exists');
select has_table('public', 'plan_revisions', 'plan_revisions exists');
select has_table('public', 'task_progress', 'task_progress exists');
select has_function('public', 'consume_generation_quota', array['integer', 'integer'], 'quota RPC exists');

select * from finish();
rollback;
