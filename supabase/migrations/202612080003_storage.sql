insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('product-images','product-images',false,4000000,array['image/webp'])
on conflict(id) do nothing;
