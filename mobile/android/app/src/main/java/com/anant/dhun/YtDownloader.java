package com.anant.dhun;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import okhttp3.OkHttpClient;
import okhttp3.RequestBody;
import okhttp3.ResponseBody;

import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

/** HTTP layer that NewPipeExtractor uses to talk to YouTube (OkHttp based). */
public final class YtDownloader extends Downloader {
    public static final String UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0";

    private final OkHttpClient client;

    public YtDownloader(OkHttpClient client) {
        this.client = client;
    }

    @Override
    public Response execute(Request request) throws IOException, ReCaptchaException {
        final String url = request.url();
        final byte[] data = request.dataToSend();
        RequestBody body = data == null ? null : RequestBody.create(data);

        okhttp3.Request.Builder rb = new okhttp3.Request.Builder()
                .method(request.httpMethod(), body)
                .url(url)
                .addHeader("User-Agent", UA);

        Map<String, List<String>> headers = request.headers();
        if (headers != null) {
            for (Map.Entry<String, List<String>> h : headers.entrySet()) {
                rb.removeHeader(h.getKey());
                for (String v : h.getValue()) rb.addHeader(h.getKey(), v);
            }
        }

        try (okhttp3.Response r = client.newCall(rb.build()).execute()) {
            if (r.code() == 429) throw new ReCaptchaException("reCaptcha challenge requested", url);
            ResponseBody rbody = r.body();
            String text = rbody == null ? null : rbody.string();
            return new Response(r.code(), r.message(), r.headers().toMultimap(), text,
                    r.request().url().toString());
        }
    }
}
