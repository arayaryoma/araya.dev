mod client_ip;

use std::{
    io::{self, prelude::*, BufReader},
    net::{TcpListener, TcpStream},
    time::Duration,
};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:3001").unwrap();
    for stream in listener.incoming() {
        let Ok(stream) = stream else { continue };
        // Every request is served on this one thread, so a client that sends
        // garbage or stalls must cost only its own connection, never the server.
        if let Err(error) = handle_connection(stream) {
            eprintln!("myip: {error}");
        }
    }
}

fn handle_connection(mut stream: TcpStream) -> io::Result<()> {
    stream.set_read_timeout(Some(Duration::from_secs(5)))?;
    stream.set_write_timeout(Some(Duration::from_secs(5)))?;
    let peer_ip = stream.peer_addr()?.ip();

    let mut http_request_lines = Vec::new();
    for line in BufReader::new(&mut stream).lines() {
        let line = line?;
        if line.is_empty() {
            break;
        }
        http_request_lines.push(line);
    }

    let Some(request_line) = http_request_lines.first() else {
        return Ok(());
    };

    let contents = client_ip::client_ip(&http_request_lines[1..], peer_ip).to_string();

    let response = if !request_line.starts_with("GET ") {
        "HTTP/1.1 405 Method Not Allowed\r\ncontent-length: 0\r\nconnection: close\r\n\r\n"
            .to_string()
    } else if request_line == "GET / HTTP/1.1" {
        let length = contents.len();
        format!(
            "HTTP/1.1 200 OK\r\ncontent-type: text/plain; charset=utf-8\r\nx-content-type-options: nosniff\r\ncontent-length: {length}\r\nconnection: close\r\n\r\n{contents}"
        )
    } else {
        "HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\nconnection: close\r\n\r\n".to_string()
    };
    stream.write_all(response.as_bytes())
}
