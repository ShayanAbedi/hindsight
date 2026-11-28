# Code picks the archetype; the model only writes the roast

The archetype is assigned by deterministic, tested rules in a fixed priority order, and the model is asked only to write a roast for the archetype it is given. Letting the model choose would make the finale untestable and would break the fallback: when the model is slow or fails, the template line must still match the archetype on the card.
