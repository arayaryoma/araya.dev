dist = "/var/www/araya.dev/blog.araya.dev/dist"

Proc.new do |env|
  path = env["PATH_INFO"]

  # Old permalinks put the date in its own segment.
  if m = %r{\A/posts/(\d{4}-\d{2}-\d{2})/(.+\.html)\z}i.match(path)
    next [307, {"location" => "/posts/#{m[1]}-#{m[2]}"}, []]
  end

  # Posts used to be published as <slug>.html; they are now <slug>/index.html.
  m = %r{\A(/posts/.+)\.html\z}i.match(path)
  # Rewriting only when the target exists also stops "index.html" from being
  # rewritten again without end.
  if m && !m[1].include?("..") && !File.file?(dist + path) && File.file?("#{dist}#{m[1]}/index.html")
    next [307, {"x-reproxy-url" => "#{m[1]}/index.html"}, []]
  end

  next [399, {}, []] unless path.end_with?(".css")

  status, headers, body = H2O.next.call(env)
  headers["cache-control"] = "max-age=31536000" if status == 200 || status == 304
  [status, headers, body]
end
