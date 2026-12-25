-- Run once in Supabase > SQL Editor (after SECURITY_AND_DEMO.sql)
alter table blog_posts add column if not exists cover_url text;
alter table blog_posts add column if not exists cover_layout text default 'full';

insert into storage.buckets (id, name, public) values ('blog-covers','blog-covers', true) on conflict (id) do nothing;
drop policy if exists "covers_staff_upload" on storage.objects;
create policy "covers_staff_upload" on storage.objects for insert
  with check (bucket_id = 'blog-covers' and public.get_my_role() in ('admin','vet'));

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public'
    and tablename not in (select tablename from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public')
  loop execute format('alter publication supabase_realtime add table public.%I', t); end loop;
end $$;

update blog_posts set content = $t$As pet owners, we want to share everything with our beloved dogs — including our meals. However, many common human foods can be toxic or harmful to dogs, sometimes fatally so.
Chocolate contains theobromine and caffeine, both of which dogs cannot metabolise effectively. Even small amounts can cause vomiting, diarrhoea, rapid heart rate, and in severe cases, seizures or death. Dark chocolate and baking chocolate are the most dangerous.
Grapes and raisins are another serious threat. While the exact toxic substance is still unknown, even a small amount can cause sudden kidney failure in dogs. Symptoms include lethargy, vomiting, and decreased urination.
Onions, garlic, leeks, and chives — whether raw, cooked, or powdered — damage a dog's red blood cells, leading to anaemia. Look out for weakness, reduced appetite, and pale gums.
Xylitol, an artificial sweetener found in sugar-free gum, candies, and some peanut butters, can cause a rapid release of insulin in dogs, leading to hypoglycaemia (low blood sugar), seizures, and liver failure.
Macadamia nuts can cause weakness, hyperthermia, vomiting, and tremors. Avocado contains persin, which causes vomiting and diarrhoea in dogs. Alcohol, even in small amounts, causes dangerous drops in blood sugar, blood pressure, and body temperature.
When in doubt, keep human food out of reach and consult your veterinarian before introducing anything new to your dog's diet. A healthy, balanced commercial diet formulated for your dog's life stage is always the safest choice.$t$ where category = 'Nutrition' and coalesce(trim(content),'') = '';
update blog_posts set content = $t$Vaccinations are one of the most powerful tools we have to protect our cats from serious, often fatal diseases. A proper vaccination schedule is the foundation of every cat's preventive healthcare plan.
Core vaccines are recommended for all cats regardless of lifestyle. These include the FVRCP (feline viral rhinotracheitis, calicivirus, and panleukopenia) combination vaccine, and rabies. These diseases spread easily and carry high mortality rates.
Kittens receive their first FVRCP vaccine as early as 6–8 weeks of age, with boosters every 3–4 weeks until 16 weeks old. This multi-dose protocol is essential because maternal antibodies can interfere with vaccine effectiveness in young kittens.
After the initial kitten series, adult cats require a booster at one year, then every one to three years depending on the vaccine type and your veterinarian's recommendation. Rabies boosters follow local legal requirements.
Non-core vaccines — such as those for feline leukaemia virus (FeLV), feline infectious peritonitis (FIP), and Bordetella — are recommended based on individual risk factors like outdoor access, multi-cat households, or boarding.
Side effects are usually mild and short-lived: slight lethargy, reduced appetite, or a small lump at the injection site. Serious reactions are rare but possible — contact your vet immediately if your cat shows facial swelling, difficulty breathing, or collapse.
Keep a vaccination record and schedule annual wellness exams. Your veterinarian will assess your cat's lifestyle and health status to tailor a vaccination plan that provides optimal protection throughout every life stage.$t$ where category = 'Prevention' and coalesce(trim(content),'') = '';
update blog_posts set content = $t$Dental disease is the most common health problem seen in pets, affecting over 70% of dogs and cats by age three. Yet it remains one of the most preventable — starting with regular tooth brushing at home.
The goal is to disrupt the bacterial biofilm (plaque) before it mineralises into tartar. Brushing even a few times per week can significantly reduce the buildup that leads to gingivitis, periodontal disease, and eventual tooth loss.
Start slow. Let your pet taste the pet-safe toothpaste (never use human toothpaste — xylitol and fluoride are toxic to pets) from your finger first. Gradually introduce a finger brush, then a soft-bristled pet toothbrush over several days or weeks.
Use gentle circular motions along the gum line, focusing on the outer surfaces of the back teeth where tartar accumulates most rapidly. Aim for 30–60 seconds per side. Most pets learn to tolerate — and some even enjoy — brushing with positive reinforcement.
Dental chews, water additives, and dental diets can supplement brushing but are not substitutes. Look for products carrying the Veterinary Oral Health Council (VOHC) seal of approval, which indicates proven efficacy.
Annual professional dental cleanings under anaesthesia allow complete scaling, polishing, and radiographic evaluation of every tooth and root. Early detection of disease means less invasive — and less expensive — treatment.
A healthy mouth means a healthier body. Periodontal bacteria can enter the bloodstream and affect the heart, kidneys, and liver. Investing five minutes in dental care today can add years to your pet's life.$t$ where category = 'Dental' and coalesce(trim(content),'') = '';
update blog_posts set content = $t$Cats are notorious for sleeping — adults average 12–16 hours per day, and some sleep up to 20 hours. Far from laziness, this rest pattern is deeply rooted in feline biology and evolutionary history.
Cats are crepuscular by nature, most active at dawn and dusk when their prey is easiest to catch. The long daytime sleep conserves energy for intense short bursts of hunting activity. Even domesticated cats retain this hardwired rhythm.
Sleep cycles in cats include both REM (rapid eye movement) and non-REM phases. During REM sleep you may notice whisker twitching, paw movements, or soft chirping — your cat is likely dreaming, possibly replaying hunting sequences.
Kittens and senior cats sleep even more than adults. Kittens need sleep for growth hormone release and neural development. Older cats tire more easily and often nap throughout the day due to the natural slowdown of ageing.
Environmental factors influence sleep patterns significantly. A cat in a quiet, safe, warm home will sleep more deeply. Stress, pain, or illness can cause restlessness, excessive sleep, or disrupted patterns.
If your cat's sleep habits change abruptly — sleeping far more than usual, difficulty waking, or sleeping in unusual positions — this can signal pain, illness, or depression. A veterinary check is warranted.
Provide your cat with multiple comfortable sleeping spots at varying heights. A perch near a window, a cosy bed in a quiet room, and a warm spot near you all give your cat options to self-regulate their rest — and feel secure in their environment.$t$ where category = 'Wellness' and coalesce(trim(content),'') = '';
update blog_posts set content = $t$Exercise is not a one-size-fits-all prescription for dogs. The right amount, intensity, and type of activity varies enormously based on breed, age, size, and individual health status.
Working and sporting breeds — Border Collies, Siberian Huskies, Vizslas, Belgian Malinois — were bred for endurance. They need 2+ hours of vigorous exercise daily, plus mental stimulation. Under-exercised, they develop destructive behaviours, anxiety, and weight problems.
Terriers are smaller but tenacious. Jack Russells, Airedale Terriers, and Fox Terriers have high energy relative to their size and need at least an hour of active play and exploration daily.
Brachycephalic breeds — Bulldogs, Pugs, French Bulldogs, Boston Terriers — have compromised airways and cannot tolerate sustained vigorous exercise, especially in heat. Short, frequent, low-intensity sessions are safer and healthier.
Large and giant breeds like Great Danes, Saint Bernards, and Mastiffs need moderate exercise but are prone to joint problems. Avoid high-impact activities like jumping or running on hard surfaces until they are fully grown (18–24 months).
Puppies of all breeds have growth plates that don't close until 12–18 months. Excessive forced exercise before closure can cause permanent joint damage. Stick to free play and short leash walks, letting the puppy self-limit activity.
Senior dogs benefit enormously from regular gentle exercise for joint health, weight management, and mental wellbeing — but intensity should decrease with age. Swimming is ideal: full-body, low-impact, and often loved by dogs who struggle with walking.$t$ where category = 'Exercise' and coalesce(trim(content),'') = '';
update blog_posts set content = $t$Knowing basic pet first aid can mean the difference between life and death in an emergency. Every pet owner should have a plan and a stocked kit before they ever need it.
Your first aid kit should include: sterile gauze and bandage rolls, adhesive medical tape, blunt-tip scissors, a digital rectal thermometer, saline solution, antiseptic wipes, a muzzle (even the gentlest dog may bite in pain), and your vet's emergency number.
In case of a wound, apply direct pressure with clean gauze. Do not remove embedded objects — stabilise them and get to a vet immediately. Flush superficial wounds with saline. Avoid hydrogen peroxide, which damages tissue.
If your pet is choking, look into their mouth only if they are unconscious. Blind finger sweeps can push objects deeper. For conscious pets, perform modified Heimlich manoeuvres — firm upward thrusts below the ribcage.
For poisoning, call your vet or animal poison control immediately. Do not induce vomiting unless instructed — for some toxins, vomiting causes additional damage. Bring the packaging or a sample of the suspected substance.
Heatstroke is a rapid killer. Move the pet to shade, apply cool (not cold) water to the body, particularly the neck, armpits, and groin. Fan them and offer small sips of water if conscious. Get to a vet immediately.
CPR for pets follows the same principles as human CPR — ABC: Airway, Breathing, Circulation. Ask your veterinarian about a hands-on pet first aid course. Preparation and calm action in an emergency saves lives.$t$ where category = 'First Aid' and coalesce(trim(content),'') = '';

drop policy if exists "covers_read" on storage.objects;
create policy "covers_read" on storage.objects for select using (bucket_id = 'blog-covers');
notify pgrst, 'reload schema';

-- Check: expect bucket = 1 and columns = 2
select (select count(*) from storage.buckets where id = 'blog-covers') as bucket,
       (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'blog_posts' and column_name in ('cover_url','cover_layout')) as columns;
