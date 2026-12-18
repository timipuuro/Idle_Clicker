<?php
header("Content-Type: application/json; charset=utf-8");

const LEADERBOARD_FILE = __DIR__ . "/leaderboard.json";

function sendJson($data, $status = 200) {
    http_response_code($status);
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);

    if ($json === false) {
        http_response_code(500);
        echo '{"error":"JSON-koodaus epäonnistui"}';
        exit;
    }

    header("Cache-Control: no-store");
    echo $json;
    exit;
}

function openLeaderboardFile() {
    $handle = fopen(LEADERBOARD_FILE, "c+");

    if ($handle === false) {
        sendJson(["error" => "Leaderboard-tiedoston avaaminen epäonnistui"], 500);
    }

    return $handle;
}

function readLeaderboard($handle) {
    rewind($handle);
    $contents = stream_get_contents($handle);

    if ($contents === false || trim($contents) === "") {
        return [];
    }

    try {
        $entries = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
    } catch (Throwable $error) {
        sendJson(["error" => "Leaderboard-tiedosto on vioittunut"], 500);
    }

    if (!is_array($entries)) {
        sendJson(["error" => "Leaderboard-tiedosto on vioittunut"], 500);
    }

    $validEntries = [];

    foreach ($entries as $entry) {
        if (
            !is_array($entry) ||
            !isset($entry["name"], $entry["score"], $entry["date"]) ||
            !is_string($entry["name"]) ||
            !is_int($entry["score"]) ||
            $entry["score"] < 0 ||
            !is_string($entry["date"])
        ) {
            sendJson(["error" => "Leaderboard-tiedosto on vioittunut"], 500);
        }

        $validEntries[] = [
            "name" => trim($entry["name"]),
            "score" => $entry["score"],
            "date" => $entry["date"]
        ];
    }

    return $validEntries;
}

function writeLeaderboard($handle, $entries) {
    rewind($handle);

    $json = json_encode(
        $entries,
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );

    if ($json === false) {
        sendJson(["error" => "Leaderboardin tallennus epäonnistui"], 500);
    }

    if (!ftruncate($handle, 0)) {
        sendJson(["error" => "Leaderboardin tallennus epäonnistui"], 500);
    }

    rewind($handle);
    $length = strlen($json);
    $written = 0;

    while ($written < $length) {
        $chunk = fwrite($handle, substr($json, $written));

        if ($chunk === false || $chunk === 0) {
            sendJson(["error" => "Leaderboardin tallennus epäonnistui"], 500);
        }

        $written += $chunk;
    }

    if (!fflush($handle)) {
        sendJson(["error" => "Leaderboardin tallennus epäonnistui"], 500);
    }
}

function sortLeaderboard($entries) {
    usort($entries, function ($a, $b) {
        $scoreComparison = $b["score"] <=> $a["score"];

        if ($scoreComparison !== 0) {
            return $scoreComparison;
        }

        return strcmp($a["date"], $b["date"]);
    });

    return array_slice($entries, 0, 10);
}

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    header("Allow: GET, POST, OPTIONS");
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    $handle = openLeaderboardFile();

    if (!flock($handle, LOCK_SH)) {
        fclose($handle);
        sendJson(["error" => "Leaderboardin lukitus epäonnistui"], 500);
    }

    $entries = sortLeaderboard(readLeaderboard($handle));

    flock($handle, LOCK_UN);
    fclose($handle);

    sendJson($entries);
}


if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $input = json_decode(file_get_contents("php://input"), true);

    $name = is_array($input) &&
        isset($input["name"]) &&
        is_string($input["name"])
        ? trim($input["name"])
        : "";

    $score = is_array($input) && isset($input["score"])
        ? $input["score"]
        : null;

    if (
        $name === "" ||
        strlen($name) > 20 ||
        !is_int($score) ||
        $score < 0
    ) {
        sendJson(["error" => "Virheellinen nimi tai pisteet"], 400);
    }

    $handle = openLeaderboardFile();

    if (!flock($handle, LOCK_EX)) {
        fclose($handle);
        sendJson(["error" => "Leaderboardin lukitus epäonnistui"], 500);
    }

    $entries = readLeaderboard($handle);

    $entries[] = [
        "name" => $name,
        "score" => $score,
        "date" => gmdate("Y-m-d\TH:i:s\Z")
    ];

    $entries = sortLeaderboard($entries);
    writeLeaderboard($handle, $entries);

    flock($handle, LOCK_UN);
    fclose($handle);

    sendJson(["success" => true]);
}

header("Allow: GET, POST, OPTIONS");
sendJson(["error" => "Metodi ei ole sallittu"], 405);
