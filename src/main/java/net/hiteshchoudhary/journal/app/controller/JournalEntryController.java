package net.hiteshchoudhary.journal.app.controller;

import net.hiteshchoudhary.journal.app.entity.JournalEntry;
import org.springframework.web.bind.annotation.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/_journal")

public class JournalEntryController {

    private Map<String, JournalEntry> journalEntries = new HashMap<>();


    @GetMapping
    public ArrayList<JournalEntry> getAll(){
        return new ArrayList<>(journalEntries.values());
    }


    @PostMapping
    public boolean createEntry(@RequestBody JournalEntry myEntry ){
        journalEntries.put(myEntry.getId(),myEntry);
     return true ;

    }
    @GetMapping("id/{myId}")
    public JournalEntry getById(@PathVariable String myId){
        return journalEntries.get(myId);
    }
}
