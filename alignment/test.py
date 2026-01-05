import os
from io import BytesIO
from elevenlabs.client import ElevenLabs
import requests
from dotenv import load_dotenv
import json
import dataclasses
import unicodedata


def to_plain(obj):
    # pydantic v2
    if hasattr(obj, "model_dump"):
        return obj.model_dump()            # returns dict/list/primitives
    # pydantic v2 convenience (direct json)
    if hasattr(obj, "model_dump_json"):
        try:
            return json.loads(obj.model_dump_json())
        except Exception:
            pass
    # pydantic v1
    if hasattr(obj, "dict"):
        return obj.dict()
    # dataclass
    if dataclasses.is_dataclass(obj):
        return dataclasses.asdict(obj)
    # fallback: use __dict__ if available (may include non-serializable items)
    if hasattr(obj, "__dict__"):
        return {k: to_plain(v) for k, v in obj.__dict__.items()}
    # primitive or unsupported type -> return as-is (json will error if not serializable)
    return obj

def is_punctuation(token: str) -> bool:
    # returns True if every codepoint in token is punctuation or symbol
    return all(unicodedata.category(ch).startswith(('P','S')) for ch in token)


def main():
    text_c1 = "道可道，非常道。名可名，非常名。無名天地之始；有名萬物之母。故常無欲，以觀其妙；常有欲，以觀其徼。此兩者，同出而異名，同謂之玄。玄之又玄，衆妙之門。"
    text_c2 = "天下皆知美之為美，斯惡已。皆知善之為善，斯不善已。故有無相生，難易相成，長短相較，高下相傾，音聲相和，前後相隨。是以聖人處無為之事，行不言之教；萬物作焉而不辭，生而不有。為而不恃，功成而弗居。夫唯弗居，是以不去。" 

    audio_c1 = "https://ik.imagekit.io/dcd/ddj-1.mp3?updatedAt=1765921960422"
    audio_c2 = "https://ik.imagekit.io/dcd/ddj-2.mp3?updatedAt=1765921935679"

    load_dotenv()
    elevenlabs = ElevenLabs(
        api_key=os.getenv("ELEVENLABS_API_KEY"),
    )
    audio_url = audio_c2
    response = requests.get(audio_url)
    audio_data = BytesIO(response.content)
    # Perform the text-to-speech conversion
    transcription = elevenlabs.forced_alignment.create(
        file=audio_data,
        text=text_c2
    )

    # print(type(transcription))

    plain = to_plain(transcription)
    # print(plain)


    # Dump to JSON with pretty printing and UTF-8-safe output (for Chinese)
    json_text = json.dumps(plain, ensure_ascii=False, indent=2)

    # print(json_text)
    data = json.loads(json_text)
    characters = data.get("characters", [])


    for i in range(len(characters)):
        item = characters[i]
        text = item.get("text", "")
        if is_punctuation(text):
            # assume first character is always non-punctuation
            if i > 0 and i + 1 < len(characters):
                prev_item = characters[i-1]
                next_item = characters[i+1]
                # print(f"prev item: {prev_item.get("text")}; curr item: {item.get("text")}")
                # print(f"prev item end: {prev_item.get("end")}; curr item end: {item.get("end")}")

                prev_item['end'] = max(prev_item.get("end"), next_item.get("start"))

            item['end'] = None
            item['start'] = None




                # print(f"prev item end: {prev_item.get("end")}; curr item end: {item.get("end")}")
    for item in characters:
        if is_punctuation(item.get("text")):
            continue
        item['end'] -= 0.5
        item['start'] -= 0.5
        
        

    final_ret = {"characters": characters}
    final_ret = json.dumps(final_ret, ensure_ascii=False, indent=2)           



    # Write the transcription to a local file (create/overwrite `transcription.txt`)
    with open("../public/ddj-2-fa.json", "w", encoding="utf-8") as out_f:
        out_f.write(final_ret)

main()

    # punctuation that can be inside text

    # likely
    # '。',  # Ideographic Full Stop (Period)
    # '，',  # Full-width Comma
    # '；',  # Full-width Semicolon
    # '：',  # Full-width Colon
    # '？',  # Full-width Question Mark
    # '！',  # Full-width Exclamation Mark
    # '、',  # Ideographic Comma (Dunhao)
    # '·',   # Middle Dot
    # '.',   # Standard Period (used in numbering)
    # ':'    # Standard Colon (used in section headers)

    #unlikely
    # '「',  # Left Corner Bracket (Quotation)
    # '」',  # Right Corner Bracket (Quotation)
    # '《',  # Left Double Angle Bracket (Book Title)
    # '》',  # Right Double Angle Bracket (Book Title)
    # '（',  # Full-width Left Parenthesis
    # '）',  # Full-width Right Parenthesis
    