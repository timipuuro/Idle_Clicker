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

    return is_array($entries) ? $entries : [];
}

function writeLeaderboard($handle, $entries) {
    rewind($handle);
    ftruncate($handle, 0);

    $json = json_encode(
        $entries,
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );

    if ($json === false || fwrite($handle, $json) === false) {
        sendJson(["error" => "Leaderboardin tallennus epäonnistui"], 500);
    }

    fflush($handle);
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
